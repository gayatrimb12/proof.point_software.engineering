import pytest


@pytest.fixture
def alice(seeded_client, login):
    login(seeded_client, "alice")
    return seeded_client


def wallet(client):
    res = client.get("/api/wallet")
    assert res.status_code == 200, res.get_json()
    return res.get_json()


def test_wallet_requires_login(client):
    assert client.get("/api/wallet").status_code == 401
    assert client.get("/api/wallet/transactions").status_code == 401
    assert client.post("/api/wallet/top-up", json={"amount_cents": 1000}).status_code == 401
    assert client.post("/api/wallet/spend", json={"amount_cents": 100}).status_code == 401


def test_wallet_is_auto_created_with_zero_balance(alice):
    data = wallet(alice)
    assert data["wallet"]["balance_cents"] == 0
    assert data["wallet"]["currency"] == "USD"
    assert data["transactions"] == []

    # Repeated reads return the same wallet.
    assert wallet(alice)["wallet"]["id"] == data["wallet"]["id"]


def test_top_up_credits_and_records_balance_after(alice):
    res = alice.post("/api/wallet/top-up", json={"amount_cents": 2500})
    assert res.status_code == 201, res.get_json()
    data = res.get_json()
    assert data["balance_cents"] == 2500
    assert data["transaction"]["type"] == "credit"
    assert data["transaction"]["amount_cents"] == 2500
    assert data["transaction"]["balance_after_cents"] == 2500
    assert data["transaction"]["description"] == "Test top-up"

    res = alice.post(
        "/api/wallet/top-up",
        json={"amount_cents": 500, "description": "Payday"},
    )
    assert res.status_code == 201, res.get_json()
    assert res.get_json()["balance_cents"] == 3000
    assert res.get_json()["transaction"]["balance_after_cents"] == 3000

    data = wallet(alice)
    assert data["wallet"]["balance_cents"] == 3000
    assert [t["amount_cents"] for t in data["transactions"]] == [500, 2500]


def test_spend_debits_the_wallet(alice):
    alice.post("/api/wallet/top-up", json={"amount_cents": 1000})

    res = alice.post(
        "/api/wallet/spend",
        json={"amount_cents": 375, "description": "Case export"},
    )
    assert res.status_code == 201, res.get_json()
    data = res.get_json()
    assert data["balance_cents"] == 625
    assert data["transaction"]["type"] == "debit"
    assert data["transaction"]["balance_after_cents"] == 625
    assert data["transaction"]["description"] == "Case export"


def test_spend_more_than_balance_is_rejected(alice):
    alice.post("/api/wallet/top-up", json={"amount_cents": 500})

    res = alice.post("/api/wallet/spend", json={"amount_cents": 501})
    assert res.status_code == 400
    assert "Insufficient" in res.get_json()["error"]

    data = wallet(alice)
    assert data["wallet"]["balance_cents"] == 500
    assert len(data["transactions"]) == 1


def test_top_up_validation(alice):
    for payload in (
        {},
        {"amount_cents": 0},
        {"amount_cents": -500},
        {"amount_cents": 10.5},
        {"amount_cents": "1000"},
        {"amount_cents": True},
        {"amount_cents": 99},        # below the $1.00 minimum
        {"amount_cents": 100_001},   # above the $1,000.00 maximum
    ):
        res = alice.post("/api/wallet/top-up", json=payload)
        assert res.status_code == 400, payload

    assert wallet(alice)["wallet"]["balance_cents"] == 0


def test_spend_validation(alice):
    alice.post("/api/wallet/top-up", json={"amount_cents": 1000})
    for payload in (
        {},
        {"amount_cents": 0},
        {"amount_cents": -100},
        {"amount_cents": 2.5},
        {"amount_cents": "100"},
    ):
        res = alice.post("/api/wallet/spend", json=payload)
        assert res.status_code == 400, payload

    assert wallet(alice)["wallet"]["balance_cents"] == 1000


def test_reference_makes_top_up_idempotent(alice):
    payload = {"amount_cents": 1000, "reference": "test-payment-1"}
    first = alice.post("/api/wallet/top-up", json=payload)
    assert first.status_code == 201, first.get_json()

    second = alice.post("/api/wallet/top-up", json=payload)
    assert second.status_code == 201, second.get_json()
    assert second.get_json()["transaction"]["id"] == first.get_json()["transaction"]["id"]
    assert second.get_json()["balance_cents"] == 1000

    data = wallet(alice)
    assert data["wallet"]["balance_cents"] == 1000
    assert len(data["transactions"]) == 1


def test_users_only_see_their_own_wallet(alice, seeded_app, login):
    alice.post("/api/wallet/top-up", json={"amount_cents": 4200})

    bob = seeded_app.test_client()
    login(bob, "bob")
    data = wallet(bob)
    assert data["wallet"]["balance_cents"] == 0
    assert data["transactions"] == []

    bob.post("/api/wallet/top-up", json={"amount_cents": 100})
    assert wallet(bob)["wallet"]["balance_cents"] == 100
    assert wallet(alice)["wallet"]["balance_cents"] == 4200

    alice_transactions = alice.get("/api/wallet/transactions").get_json()
    assert alice_transactions["count"] == 1
    assert alice_transactions["transactions"][0]["amount_cents"] == 4200


def seed_history(client):
    client.post(
        "/api/wallet/top-up",
        json={"amount_cents": 5000, "description": "Payday top-up"},
    )
    client.post(
        "/api/wallet/top-up",
        json={"amount_cents": 1000, "description": "Bonus, with comma"},
    )
    client.post(
        "/api/wallet/spend",
        json={"amount_cents": 375, "description": "Case export"},
    )
    client.post(
        "/api/wallet/spend",
        json={"amount_cents": 125, "description": "Printing"},
    )


def test_transaction_history_type_filter(alice):
    seed_history(alice)

    credits = alice.get("/api/wallet/transactions?type=credit").get_json()
    assert credits["total"] == 2
    assert credits["count"] == 2
    assert all(t["type"] == "credit" for t in credits["transactions"])

    debits = alice.get("/api/wallet/transactions?type=debit").get_json()
    assert debits["total"] == 2
    assert [t["description"] for t in debits["transactions"]] == [
        "Printing",
        "Case export",
    ]


def test_transaction_history_search(alice):
    seed_history(alice)

    data = alice.get("/api/wallet/transactions?search=CASE").get_json()
    assert data["total"] == 1
    assert data["transactions"][0]["description"] == "Case export"

    data = alice.get("/api/wallet/transactions?search=top-up").get_json()
    assert data["total"] == 1

    data = alice.get("/api/wallet/transactions?search=nope").get_json()
    assert data["total"] == 0
    assert data["transactions"] == []


def test_transaction_history_date_range(alice, seeded_app):
    from datetime import datetime

    from backend.extensions import db
    from backend.models import WalletTransaction

    seed_history(alice)
    with seeded_app.app_context():
        transactions = db.session.scalars(
            db.select(WalletTransaction).order_by(WalletTransaction.id)
        ).all()
        for transaction, day in zip(transactions, (1, 5, 10, 20)):
            transaction.created_at = datetime(2026, 12, day, 12, 0)
        db.session.commit()

    data = alice.get(
        "/api/wallet/transactions?date_from=2026-12-05&date_to=2026-12-10"
    ).get_json()
    assert data["total"] == 2
    assert [t["description"] for t in data["transactions"]] == [
        "Case export",
        "Bonus, with comma",
    ]

    data = alice.get("/api/wallet/transactions?date_to=2026-12-01").get_json()
    assert data["total"] == 1

    data = alice.get("/api/wallet/transactions?date_from=2026-12-20").get_json()
    assert data["total"] == 1


def test_transaction_history_invalid_params(alice):
    for query in (
        "type=refund",
        "date_from=12-01-2026",
        "date_to=2026-13-01",
        "date_from=2026-12-10&date_to=2026-12-01",
        "offset=-1",
        "offset=abc",
        "limit=abc",
    ):
        res = alice.get(f"/api/wallet/transactions?{query}")
        assert res.status_code == 400, query
        assert "error" in res.get_json()

    res = alice.get("/api/wallet/transactions/export.csv?type=refund")
    assert res.status_code == 400


def test_transaction_history_pagination(alice):
    seed_history(alice)

    first = alice.get("/api/wallet/transactions?limit=3&offset=0").get_json()
    assert first["total"] == 4
    assert first["count"] == 3

    second = alice.get("/api/wallet/transactions?limit=3&offset=3").get_json()
    assert second["total"] == 4
    assert second["count"] == 1

    ids = [t["id"] for t in first["transactions"] + second["transactions"]]
    assert len(set(ids)) == 4


def test_transaction_history_csv_export(alice):
    import csv
    import io

    seed_history(alice)

    res = alice.get("/api/wallet/transactions/export.csv")
    assert res.status_code == 200
    assert res.mimetype == "text/csv"
    assert "attachment" in res.headers["Content-Disposition"]
    assert "proofpoint-transactions.csv" in res.headers["Content-Disposition"]

    rows = list(csv.DictReader(io.StringIO(res.get_data(as_text=True))))
    assert len(rows) == 4
    assert list(rows[0].keys()) == [
        "id",
        "created_at",
        "type",
        "amount_cents",
        "amount_usd",
        "balance_after_cents",
        "description",
        "reference",
    ]
    # Newest first; the description containing a comma survives quoting.
    assert rows[0]["description"] == "Printing"
    assert rows[0]["type"] == "debit"
    assert rows[0]["amount_usd"] == "1.25"
    assert "Bonus, with comma" in [row["description"] for row in rows]

    res = alice.get("/api/wallet/transactions/export.csv?type=credit")
    rows = list(csv.DictReader(io.StringIO(res.get_data(as_text=True))))
    assert len(rows) == 2
    assert all(row["type"] == "credit" for row in rows)

    res = alice.get("/api/wallet/transactions/export.csv?search=printing")
    rows = list(csv.DictReader(io.StringIO(res.get_data(as_text=True))))
    assert len(rows) == 1
    assert rows[0]["description"] == "Printing"


def test_transaction_history_csv_export_requires_login_and_is_scoped(
    client, alice, seeded_app, login
):
    assert client.get("/api/wallet/transactions/export.csv").status_code == 401

    seed_history(alice)
    bob = seeded_app.test_client()
    login(bob, "bob")
    bob.post(
        "/api/wallet/top-up",
        json={"amount_cents": 700, "description": "Bob funds"},
    )

    bob_csv = bob.get("/api/wallet/transactions/export.csv").get_data(as_text=True)
    assert "Bob funds" in bob_csv
    assert "Payday top-up" not in bob_csv

    bob_history = bob.get("/api/wallet/transactions").get_json()
    assert bob_history["total"] == 1
