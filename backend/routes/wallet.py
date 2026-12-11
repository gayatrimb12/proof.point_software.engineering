import csv
import io
from datetime import date, datetime, time, timedelta

from flask import Blueprint, Response, g, jsonify, request

from backend.extensions import db
from backend.models import WalletTransaction
from backend.permissions import error, login_required
from backend.wallet import (
    InsufficientFundsError,
    credit_wallet,
    debit_wallet,
    get_or_create_wallet,
    wallet_balance_cents,
)

wallet_bp = Blueprint("wallet", __name__, url_prefix="/api/wallet")

# Test-mode top-up limits, in cents ($1.00-$1,000.00). No real money moves
# until a payment provider is connected.
MIN_TOP_UP_CENTS = 100
MAX_TOP_UP_CENTS = 100_000

DEFAULT_LIMIT = 20
MAX_LIMIT = 100
MAX_EXPORT_ROWS = 10_000


def _recent_transactions(wallet, limit):
    return db.session.scalars(
        db.select(WalletTransaction)
        .where(WalletTransaction.wallet_id == wallet.id)
        .order_by(
            WalletTransaction.created_at.desc(), WalletTransaction.id.desc()
        )
        .limit(limit)
    ).all()


def _parse_date(value, name):
    try:
        parsed = date.fromisoformat(value)
    except ValueError:
        return None, f"{name} must be a date in YYYY-MM-DD format"
    if parsed.isoformat() != value:
        return None, f"{name} must be a date in YYYY-MM-DD format"
    return parsed, None


def _parse_filters(args):
    """Return (filters, problem) for transaction-history query params."""
    filters = {}

    tx_type = (args.get("type") or "").strip()
    if tx_type:
        if tx_type not in ("credit", "debit"):
            return None, "type must be 'credit' or 'debit'"
        filters["type"] = tx_type

    search = (args.get("search") or "").strip()
    if search:
        filters["search"] = search

    for name in ("date_from", "date_to"):
        value = (args.get(name) or "").strip()
        if value:
            parsed, problem = _parse_date(value, name)
            if problem:
                return None, problem
            filters[name] = parsed

    if (
        "date_from" in filters
        and "date_to" in filters
        and filters["date_from"] > filters["date_to"]
    ):
        return None, "date_from must be on or before date_to"

    return filters, None


def _filter_conditions(wallet, filters):
    conditions = [WalletTransaction.wallet_id == wallet.id]
    if "type" in filters:
        conditions.append(WalletTransaction.type == filters["type"])
    if "search" in filters:
        escaped = (
            filters["search"]
            .replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_")
        )
        conditions.append(
            WalletTransaction.description.ilike(f"%{escaped}%", escape="\\")
        )
    if "date_from" in filters:
        conditions.append(
            WalletTransaction.created_at
            >= datetime.combine(filters["date_from"], time.min)
        )
    if "date_to" in filters:
        # Inclusive of the whole end date.
        conditions.append(
            WalletTransaction.created_at
            < datetime.combine(filters["date_to"] + timedelta(days=1), time.min)
        )
    return conditions


def _filtered_transactions(wallet, filters, limit, offset=0):
    return db.session.scalars(
        db.select(WalletTransaction)
        .where(*_filter_conditions(wallet, filters))
        .order_by(
            WalletTransaction.created_at.desc(), WalletTransaction.id.desc()
        )
        .limit(limit)
        .offset(offset)
    ).all()


def _wallet_payload(wallet):
    data = wallet.to_dict()
    data["balance_cents"] = wallet_balance_cents(wallet)
    return data


def _parse_amount(data):
    """Return (amount_cents, description, reference, problem)."""
    if not isinstance(data, dict) or "amount_cents" not in data:
        return None, None, None, "amount_cents is required"

    amount_cents = data["amount_cents"]
    if isinstance(amount_cents, bool) or not isinstance(amount_cents, int):
        return None, None, None, "amount_cents must be an integer number of cents"
    if amount_cents <= 0:
        return None, None, None, "amount_cents must be positive"

    description = data.get("description")
    if description is not None:
        description = str(description).strip() or None

    reference = data.get("reference")
    if reference is not None:
        reference = str(reference).strip() or None
        if reference is not None and len(reference) > 120:
            return None, None, None, "reference must be 120 characters or fewer"

    return amount_cents, description, reference, None


@wallet_bp.route("", methods=["GET"])
@login_required
def get_wallet():
    wallet = get_or_create_wallet(g.user)
    db.session.commit()
    transactions = _recent_transactions(wallet, DEFAULT_LIMIT)
    return jsonify({
        "wallet": _wallet_payload(wallet),
        "transactions": [t.to_dict() for t in transactions],
    }), 200


@wallet_bp.route("/transactions", methods=["GET"])
@login_required
def list_transactions():
    try:
        limit = int(request.args.get("limit", DEFAULT_LIMIT))
    except ValueError:
        return error("limit must be an integer", 400)
    limit = max(1, min(limit, MAX_LIMIT))

    try:
        offset = int(request.args.get("offset", 0))
    except ValueError:
        return error("offset must be an integer", 400)
    if offset < 0:
        return error("offset must be 0 or greater", 400)

    filters, problem = _parse_filters(request.args)
    if problem:
        return error(problem, 400)

    wallet = get_or_create_wallet(g.user)
    db.session.commit()
    total = db.session.scalar(
        db.select(db.func.count(WalletTransaction.id)).where(
            *_filter_conditions(wallet, filters)
        )
    )
    transactions = _filtered_transactions(wallet, filters, limit, offset)
    return jsonify({
        "transactions": [t.to_dict() for t in transactions],
        "count": len(transactions),
        "total": total,
        "balance_cents": wallet_balance_cents(wallet),
    }), 200


@wallet_bp.route("/transactions/export.csv", methods=["GET"])
@login_required
def export_transactions_csv():
    filters, problem = _parse_filters(request.args)
    if problem:
        return error(problem, 400)

    wallet = get_or_create_wallet(g.user)
    db.session.commit()
    transactions = _filtered_transactions(wallet, filters, MAX_EXPORT_ROWS)

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "id",
        "created_at",
        "type",
        "amount_cents",
        "amount_usd",
        "balance_after_cents",
        "description",
        "reference",
    ])
    for transaction in transactions:
        writer.writerow([
            transaction.id,
            transaction.created_at.isoformat()
            if transaction.created_at
            else "",
            transaction.type,
            transaction.amount_cents,
            f"{transaction.amount_cents / 100:.2f}",
            transaction.balance_after_cents,
            transaction.description or "",
            transaction.reference or "",
        ])

    return Response(
        output.getvalue(),
        mimetype="text/csv",
        headers={
            "Content-Disposition": (
                "attachment; filename=proofpoint-transactions.csv"
            )
        },
    )


@wallet_bp.route("/top-up", methods=["POST"])
@login_required
def top_up():
    """Test-mode top-up: credits the wallet without moving real money,
    until a payment provider is connected."""
    amount_cents, description, reference, problem = _parse_amount(
        request.get_json(silent=True)
    )
    if problem:
        return error(problem, 400)
    if not MIN_TOP_UP_CENTS <= amount_cents <= MAX_TOP_UP_CENTS:
        return error(
            "Top-up amount must be between $1.00 and $1,000.00", 400
        )

    wallet = get_or_create_wallet(g.user)
    transaction = credit_wallet(
        wallet,
        amount_cents,
        description=description or "Test top-up",
        reference=reference,
    )
    db.session.commit()
    return jsonify({
        "transaction": transaction.to_dict(),
        "wallet": _wallet_payload(wallet),
        "balance_cents": wallet_balance_cents(wallet),
    }), 201


@wallet_bp.route("/spend", methods=["POST"])
@login_required
def spend():
    amount_cents, description, reference, problem = _parse_amount(
        request.get_json(silent=True)
    )
    if problem:
        return error(problem, 400)

    wallet = get_or_create_wallet(g.user)
    try:
        transaction = debit_wallet(
            wallet,
            amount_cents,
            description=description or "Wallet spend",
            reference=reference,
        )
    except InsufficientFundsError as exc:
        db.session.rollback()
        return error(str(exc), 400)
    db.session.commit()
    return jsonify({
        "transaction": transaction.to_dict(),
        "wallet": _wallet_payload(wallet),
        "balance_cents": wallet_balance_cents(wallet),
    }), 201
