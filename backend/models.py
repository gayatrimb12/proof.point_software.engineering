from datetime import datetime, timezone
from werkzeug.security import check_password_hash, generate_password_hash
from backend.extensions import db


def utcnow():
    return datetime.now(timezone.utc)


def _iso(value):
    return value.isoformat() if value is not None else None


event_evidence = db.Table(
    "event_evidence",
    db.Column("event_id", db.Integer, db.ForeignKey("timeline_events.id", ondelete="CASCADE"), primary_key=True),
    db.Column("evidence_id", db.Integer, db.ForeignKey("evidence.id", ondelete="CASCADE"), primary_key=True),
)


class User(db.Model):
    __tablename__ = "users"
    __table_args__ = (
        db.CheckConstraint("role IN ('user', 'admin')", name="ck_users_role"),
    )

    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(80), unique=True, nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False)
    password_hash = db.Column(db.String(256), nullable=False)
    role = db.Column(db.String(20), nullable=False, default="user")
    is_active_account = db.Column(db.Boolean, nullable=False, default=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    memberships = db.relationship(
        "CaseMember", back_populates="user", cascade="all, delete-orphan"
    )
    wallet = db.relationship(
        "Wallet", back_populates="user", uselist=False, cascade="all, delete-orphan"
    )

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        return check_password_hash(self.password_hash, password)

    @property
    def is_admin(self):
        return self.role == "admin"

    def to_dict(self):
        return {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "role": self.role,
            "is_active_account": self.is_active_account,
            "created_at": _iso(self.created_at),
        }

    def __repr__(self):
        return f"<User {self.username}>"


CASE_STATUSES = ("Active", "Pending", "Closed")
MEMBER_ROLES = ("owner", "editor", "viewer")


class Case(db.Model):
    __tablename__ = "cases"
    __table_args__ = (
        db.CheckConstraint("status IN ('Active', 'Pending', 'Closed')", name="ck_cases_status"),
    )

    id = db.Column(db.Integer, primary_key=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text)
    category = db.Column(db.String(50), nullable=False, default="General")
    status = db.Column(db.String(20), nullable=False, default="Active")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(db.DateTime, nullable=False, default=utcnow, onupdate=utcnow)

    members = db.relationship(
        "CaseMember", back_populates="case", cascade="all, delete-orphan"
    )
    evidence_items = db.relationship(
        "Evidence", back_populates="case", cascade="all, delete-orphan"
    )
    timeline_events = db.relationship(
        "TimelineEvent",
        back_populates="case",
        cascade="all, delete-orphan",
        order_by="TimelineEvent.order_index",
    )

    @property
    def owners(self):
        return [m.user for m in self.members if m.role == "owner"]

    @property
    def collaborators(self):
        return [m.user for m in self.members if m.role in ("editor", "viewer")]

    def user_role(self, user):
        for m in self.members:
            if m.user_id == user.id:
                return m.role
        return None

    def to_dict(self, include_members=False, include_evidence=False, include_timeline=False):
        data = {
            "id": self.id,
            "title": self.title,
            "description": self.description,
            "category": self.category,
            "status": self.status,
            "created_at": _iso(self.created_at),
            "updated_at": _iso(self.updated_at),
            "evidence_count": len(self.evidence_items),
            "timeline_event_count": len(self.timeline_events),
            "member_count": len(self.members),
        }
        if include_members:
            data["members"] = [m.to_dict() for m in self.members]
        if include_evidence:
            data["evidence"] = [e.to_dict() for e in self.evidence_items]
        if include_timeline:
            data["timeline_events"] = [t.to_dict() for t in self.timeline_events]
        return data

    def __repr__(self):
        return f"<Case {self.title}>"


class CaseMember(db.Model):

    __tablename__ = "case_members"
    __table_args__ = (
        db.UniqueConstraint("case_id", "user_id", name="uq_case_members_case_user"),
        db.CheckConstraint("role IN ('owner', 'editor', 'viewer')", name="ck_case_members_role"),
    )

    id = db.Column(db.Integer, primary_key=True)
    case_id = db.Column(db.Integer, db.ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    role = db.Column(db.String(20), nullable=False, default="viewer")
    added_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    case = db.relationship("Case", back_populates="members")
    user = db.relationship("User", back_populates="memberships")

    def to_dict(self):
        return {
            "id": self.id,
            "case_id": self.case_id,
            "user_id": self.user_id,
            "username": self.user.username if self.user else None,
            "email": self.user.email if self.user else None,
            "role": self.role,
            "added_at": _iso(self.added_at),
        }


class Evidence(db.Model):
    __tablename__ = "evidence"

    id = db.Column(db.Integer, primary_key=True)
    case_id = db.Column(db.Integer, db.ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    uploaded_by = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="SET NULL"))
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text)
    evidence_type = db.Column(db.String(50), nullable=False)
    file_path = db.Column(db.String(255))
    original_filename = db.Column(db.String(255))
    mime_type = db.Column(db.String(100))
    file_hash = db.Column(db.String(64), index=True)
    linked_person = db.Column(db.String(120))
    date_assigned = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    case = db.relationship("Case", back_populates="evidence_items")
    uploader = db.relationship("User")
    linked_events = db.relationship(
        "TimelineEvent", secondary=event_evidence, back_populates="evidence_links"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "case_id": self.case_id,
            "uploaded_by": self.uploaded_by,
            "title": self.title,
            "description": self.description,
            "evidence_type": self.evidence_type,
            "file_path": self.file_path,
            "original_filename": self.original_filename,
            "mime_type": self.mime_type,
            "file_url": f"/api/evidence/{self.id}/file" if self.file_path else None,
            "file_hash": self.file_hash,
            "linked_person": self.linked_person,
            "date_assigned": _iso(self.date_assigned),
            "created_at": _iso(self.created_at),
            "event_ids": [e.id for e in self.linked_events],
        }

    def __repr__(self):
        return f"<Evidence {self.title}>"


class TimelineEvent(db.Model):
    __tablename__ = "timeline_events"

    id = db.Column(db.Integer, primary_key=True)
    case_id = db.Column(db.Integer, db.ForeignKey("cases.id", ondelete="CASCADE"), nullable=False, index=True)
    title = db.Column(db.String(150), nullable=False)
    description = db.Column(db.Text)
    event_date = db.Column(db.DateTime, nullable=False)
    order_index = db.Column(db.Integer, nullable=False, default=0)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)

    case = db.relationship("Case", back_populates="timeline_events")
    evidence_links = db.relationship(
        "Evidence", secondary=event_evidence, back_populates="linked_events"
    )

    def to_dict(self, include_evidence=False):
        data = {
            "id": self.id,
            "case_id": self.case_id,
            "title": self.title,
            "description": self.description,
            "event_date": _iso(self.event_date),
            "order_index": self.order_index,
            "created_at": _iso(self.created_at),
            "evidence_ids": [e.id for e in self.evidence_links],
        }
        if include_evidence:
            data["evidence"] = [e.to_dict() for e in self.evidence_links]
        return data

    def __repr__(self):
        return f"<TimelineEvent {self.title}>"


WALLET_TRANSACTION_TYPES = ("credit", "debit")


class Wallet(db.Model):
    """A user's in-app wallet.

    The balance is never stored as a mutable number; it is derived from the
    transaction ledger (credits minus debits), so the ledger is always the
    single source of truth. All amounts are integer cents.
    """

    __tablename__ = "wallets"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )
    currency = db.Column(db.String(3), nullable=False, default="USD")
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow)
    updated_at = db.Column(
        db.DateTime, nullable=False, default=utcnow, onupdate=utcnow
    )

    user = db.relationship("User", back_populates="wallet")
    transactions = db.relationship(
        "WalletTransaction",
        back_populates="wallet",
        cascade="all, delete-orphan",
        order_by="WalletTransaction.created_at.desc()",
    )

    @property
    def balance_cents(self):
        total = 0
        for transaction in self.transactions:
            if transaction.type == "credit":
                total += transaction.amount_cents
            else:
                total -= transaction.amount_cents
        return total

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "currency": self.currency,
            "balance_cents": self.balance_cents,
            "created_at": _iso(self.created_at),
            "updated_at": _iso(self.updated_at),
        }

    def __repr__(self):
        return f"<Wallet user={self.user_id} balance_cents={self.balance_cents}>"


class WalletTransaction(db.Model):
    """One credit or debit in a wallet's ledger. Amounts are integer cents
    and always positive; the type carries the direction."""

    __tablename__ = "wallet_transactions"
    __table_args__ = (
        db.CheckConstraint(
            "type IN ('credit', 'debit')", name="ck_wallet_transactions_type"
        ),
        db.CheckConstraint(
            "amount_cents > 0", name="ck_wallet_transactions_amount_positive"
        ),
    )

    id = db.Column(db.Integer, primary_key=True)
    wallet_id = db.Column(
        db.Integer,
        db.ForeignKey("wallets.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    type = db.Column(db.String(10), nullable=False)
    amount_cents = db.Column(db.Integer, nullable=False)
    balance_after_cents = db.Column(db.Integer, nullable=False)
    description = db.Column(db.Text)
    # Optional idempotency key: replaying the same reference returns the
    # original transaction instead of applying the amount twice.
    reference = db.Column(db.String(120), unique=True)
    created_at = db.Column(db.DateTime, nullable=False, default=utcnow, index=True)

    wallet = db.relationship("Wallet", back_populates="transactions")

    def to_dict(self):
        return {
            "id": self.id,
            "wallet_id": self.wallet_id,
            "type": self.type,
            "amount_cents": self.amount_cents,
            "balance_after_cents": self.balance_after_cents,
            "description": self.description,
            "reference": self.reference,
            "created_at": _iso(self.created_at),
        }

    def __repr__(self):
        return f"<WalletTransaction {self.type} {self.amount_cents} wallet={self.wallet_id}>"
