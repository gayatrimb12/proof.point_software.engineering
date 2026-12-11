import io

import pytest


def case_id(client, title):
    for c in client.get("/api/cases").get_json()["cases"]:
        if c["title"] == title:
            return c["id"]
    raise AssertionError(f"{title} not visible to this user")


def notifications(client):
    res = client.get("/api/notifications")
    assert res.status_code == 200, res.get_json()
    return res.get_json()


@pytest.fixture
def alice(seeded_client, login):
    login(seeded_client, "alice")
    return seeded_client


@pytest.fixture
def apartment_id(alice):
    return case_id(alice, "Apartment Dispute")


def test_notifications_require_login(client):
    assert client.get("/api/notifications").status_code == 401
    assert client.get("/api/notifications/unread-count").status_code == 401
    assert client.post("/api/notifications/read-all").status_code == 401


def test_sharing_a_case_notifies_the_new_member(alice, seeded_app, login):
    # Bob owns "Damaged Package"; Alice is not a member yet.
    bob = seeded_app.test_client()
    login(bob, "bob")
    package_id = case_id(bob, "Damaged Package")

    res = bob.post(
        f"/api/cases/{package_id}/members",
        json={"email": "alice@proofpoint.dev", "role": "viewer"},
    )
    assert res.status_code == 201, res.get_json()

    data = notifications(alice)
    assert data["unread_count"] == 1
    notification = data["notifications"][0]
    assert notification["type"] == "case_shared"
    assert notification["case_id"] == package_id
    assert notification["actor_username"] == "bob"
    assert "Damaged Package" in notification["message"]
    assert notification["is_read"] is False

    # The actor does not notify themselves.
    assert notifications(bob)["unread_count"] == 0


def test_evidence_and_timeline_activity_notify_other_members(alice, seeded_app, login, apartment_id):
    res = alice.post(
        f"/api/cases/{apartment_id}/evidence",
        data={
            "title": "New Photo",
            "evidence_type": "Image",
            "file": (io.BytesIO(b"fake image bytes"), "photo.png"),
        },
        content_type="multipart/form-data",
    )
    assert res.status_code == 201, res.get_json()

    res = alice.post(
        f"/api/cases/{apartment_id}/timeline",
        json={"title": "Landlord replied", "event_date": "2026-08-10"},
    )
    assert res.status_code == 201, res.get_json()

    bob = seeded_app.test_client()
    login(bob, "bob")
    data = notifications(bob)
    assert data["unread_count"] == 2
    types = {n["type"] for n in data["notifications"]}
    assert types == {"evidence_added", "timeline_event_added"}

    # Alice triggered both, so she gets nothing.
    assert notifications(alice)["unread_count"] == 0


def test_role_change_and_removal_notify_the_member(alice, seeded_app, login, apartment_id):
    members = alice.get(f"/api/cases/{apartment_id}/members").get_json()["members"]
    bob_member = next(m for m in members if m["username"] == "bob")

    res = alice.patch(
        f"/api/cases/{apartment_id}/members/{bob_member['id']}",
        json={"role": "viewer"},
    )
    assert res.status_code == 200, res.get_json()

    bob = seeded_app.test_client()
    login(bob, "bob")
    data = notifications(bob)
    assert data["unread_count"] == 1
    assert data["notifications"][0]["type"] == "role_changed"

    res = alice.delete(f"/api/cases/{apartment_id}/members/{bob_member['id']}")
    assert res.status_code == 200, res.get_json()

    data = notifications(bob)
    assert data["unread_count"] == 2
    removed = data["notifications"][0]
    assert removed["type"] == "member_removed"
    # No case link: Bob no longer has access to the case.
    assert removed["case_id"] is None
    assert "Apartment Dispute" in removed["message"]


def test_case_status_change_and_deletion_notify_members(alice, seeded_app, login, apartment_id):
    res = alice.patch(f"/api/cases/{apartment_id}", json={"status": "Closed"})
    assert res.status_code == 200, res.get_json()

    bob = seeded_app.test_client()
    login(bob, "bob")
    data = notifications(bob)
    assert [n["type"] for n in data["notifications"]] == ["case_updated"]

    res = alice.delete(f"/api/cases/{apartment_id}")
    assert res.status_code == 200, res.get_json()

    data = notifications(bob)
    assert data["unread_count"] == 2
    deleted = data["notifications"][0]
    assert deleted["type"] == "case_deleted"
    assert deleted["case_id"] is None
    assert "Apartment Dispute" in deleted["message"]


def test_mark_read_read_all_and_scoping(alice, seeded_app, login, apartment_id):
    alice.post(
        f"/api/cases/{apartment_id}/timeline",
        json={"title": "Inspection booked", "event_date": "2026-08-12"},
    )
    alice.post(
        f"/api/cases/{apartment_id}/timeline",
        json={"title": "Inspection done", "event_date": "2026-08-15"},
    )

    bob = seeded_app.test_client()
    login(bob, "bob")
    data = notifications(bob)
    assert data["unread_count"] == 2
    first_id = data["notifications"][0]["id"]

    # Alice cannot mark Bob's notification as read.
    assert alice.patch(f"/api/notifications/{first_id}/read").status_code == 404

    res = bob.patch(f"/api/notifications/{first_id}/read")
    assert res.status_code == 200, res.get_json()
    assert res.get_json()["unread_count"] == 1
    assert res.get_json()["notification"]["is_read"] is True

    assert bob.get("/api/notifications/unread-count").get_json() == {"unread_count": 1}
    unread = bob.get("/api/notifications?unread=true").get_json()
    assert unread["count"] == 1

    res = bob.post("/api/notifications/read-all")
    assert res.status_code == 200, res.get_json()
    assert res.get_json()["unread_count"] == 0
    assert notifications(bob)["unread_count"] == 0
