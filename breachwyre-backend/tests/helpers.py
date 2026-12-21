"""Helper utilities shared by integration tests."""

from datetime import datetime, timedelta, timezone


def future_iso(days: int = 7) -> str:
    return (datetime.now(timezone.utc) + timedelta(days=days)).isoformat()


def past_iso(days: int = 1) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def login_user(client, email: str, password: str) -> dict:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()


def register_requester(client, name: str, email: str, password: str = "Requester#2026!") -> dict:
    resp = client.post(
        "/api/auth/register",
        json={"name": name, "email": email, "password": password, "role": "requester"},
    )
    assert resp.status_code == 200, resp.text
    return resp.json()


def provision_team_user(client, admin_token: str, *, name: str, email: str, role: str, specialty: str = "Web Security") -> int:
    resp = client.post(
        "/api/admin/team",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "name": name,
            "email": email,
            "password": "TeamUser#2026!",
            "role": role,
            "specialty": specialty,
            "is_approved": True,
        },
    )
    assert resp.status_code == 200, resp.text
    return resp.json()["member_id"]


def create_and_approve_scope(
    client,
    requester_token: str,
    admin_token: str,
    *,
    target_identifier: str = "staging.example.com",
    allowed_domains: list | None = None,
    allowed_ips: list | None = None,
    expires_at: str | None = None,
) -> dict:
    payload = {
        "target_identifier": target_identifier,
        "allowed_domains": ["staging.example.com"] if allowed_domains is None else allowed_domains,
        "allowed_ips": [] if allowed_ips is None else allowed_ips,
        "ownership_proof_note": "Signed Rules of Engagement #RoE-2026-01",
        "attested_by_requester": True,
        "expires_at": expires_at or future_iso(7),
    }
    create_resp = client.post(
        "/api/scopes",
        headers={"Authorization": f"Bearer {requester_token}"},
        json=payload,
    )
    assert create_resp.status_code == 200, create_resp.text
    scope_id = create_resp.json()["id"]

    approve_resp = client.post(
        f"/api/scopes/{scope_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert approve_resp.status_code == 200, approve_resp.text
    return approve_resp.json()
