"""In-app wallet service.

Money is always integer cents, never floats. The balance is derived from
the transaction ledger (credits minus debits). Callers are responsible for
committing; these helpers only stage changes in the session.

Top-ups are test-mode until a payment provider is connected: crediting a
wallet here does not move real money. When a provider is added, its
payment-confirmation webhook should call :func:`credit_wallet` with the
provider's payment id as ``reference`` so retries stay idempotent.
"""

from sqlalchemy import case, func

from backend.extensions import db
from backend.models import Wallet, WalletTransaction, utcnow


class InsufficientFundsError(ValueError):
    """Raised when a debit exceeds the wallet's current balance."""


def get_or_create_wallet(user):
    """Return the user's wallet, creating an empty one on first use."""
    wallet = db.session.scalar(
        db.select(Wallet).where(Wallet.user_id == user.id)
    )
    if wallet is None:
        wallet = Wallet(user_id=user.id)
        db.session.add(wallet)
        db.session.flush()
    return wallet


def wallet_balance_cents(wallet):
    """Current balance in cents, derived from the ledger."""
    total = db.session.scalar(
        db.select(
            func.coalesce(
                func.sum(
                    case(
                        (
                            WalletTransaction.type == "credit",
                            WalletTransaction.amount_cents,
                        ),
                        else_=-WalletTransaction.amount_cents,
                    )
                ),
                0,
            )
        ).where(WalletTransaction.wallet_id == wallet.id)
    )
    return int(total)


def _validate_amount_cents(amount_cents):
    if isinstance(amount_cents, bool) or not isinstance(amount_cents, int):
        raise ValueError("amount_cents must be an integer number of cents")
    if amount_cents <= 0:
        raise ValueError("amount_cents must be positive")
    return amount_cents


def _existing_transaction(reference):
    if reference is None:
        return None
    return db.session.scalar(
        db.select(WalletTransaction).where(
            WalletTransaction.reference == reference
        )
    )


def _apply(wallet, transaction_type, amount_cents, description, reference):
    amount_cents = _validate_amount_cents(amount_cents)

    existing = _existing_transaction(reference)
    if existing is not None:
        return existing

    balance = wallet_balance_cents(wallet)
    if transaction_type == "credit":
        balance_after = balance + amount_cents
    else:
        if amount_cents > balance:
            raise InsufficientFundsError(
                "Insufficient wallet balance for this amount"
            )
        balance_after = balance - amount_cents

    transaction = WalletTransaction(
        wallet_id=wallet.id,
        type=transaction_type,
        amount_cents=amount_cents,
        balance_after_cents=balance_after,
        description=description,
        reference=reference,
    )
    wallet.transactions.append(transaction)
    wallet.updated_at = utcnow()
    db.session.add(transaction)
    db.session.flush()
    return transaction


def credit_wallet(wallet, amount_cents, description=None, reference=None):
    """Add funds to a wallet. Returns the (possibly pre-existing, when the
    reference was already used) transaction."""
    return _apply(wallet, "credit", amount_cents, description, reference)


def debit_wallet(wallet, amount_cents, description=None, reference=None):
    """Spend from a wallet, raising InsufficientFundsError when the balance
    is too low. Returns the transaction."""
    return _apply(wallet, "debit", amount_cents, description, reference)
