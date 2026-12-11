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
