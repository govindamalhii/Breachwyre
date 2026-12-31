"""Integration tests for RBAC, IDOR rejection, rate limiting, and structured error handling."""

from app.core import config as cfg
from tests.helpers import (
    create_and_approve_scope,
    login_user,
    provision_team_user,
    register_requester,
)


def test_rbac_privilege_escalation_and_idor_blocked(client_env):
    client = client_env["client"]
    admin_token = login_user(client, "admin@breachwyre.com", "AdminSecure#2026!Breach")["token"]

    # Self-registration cannot mint admin or auditor roles
    for forbidden_role in ("admin", "auditor"):
        r = client.post(
            "/api/auth/register",
            json={
                "name": "Attacker",
                "email": f"attacker_{forbidden_role}@example.com",
                "password": "Password#2026",
                "role": forbidden_role,
            },
        )
        assert r.status_code == 403
        body = r.json()
        assert body["error"]["code"] == "FORBIDDEN"
        assert "request_id" in body["error"]

    # Provision two requesters, two responders, and one auditor
    req_a = register_requester(client, "Requester A", "req_a@example.com")
    req_b = register_requester(client, "Requester B", "req_b@example.com")
    provision_team_user(client, admin_token, name="Responder 1", email="resp1@breachwyre.com", role="responder", specialty="Web Penetration Testing")
    provision_team_user(client, admin_token, name="Responder 2", email="resp2@breachwyre.com", role="responder", specialty="Cloud Hardening")
    provision_team_user(client, admin_token, name="Auditor 1", email="auditor1@breachwyre.com", role="auditor", specialty="Compliance Audit")

    resp1_token = login_user(client, "resp1@breachwyre.com", "TeamUser#2026!")["token"]
    resp2_token = login_user(client, "resp2@breachwyre.com", "TeamUser#2026!")["token"]
    auditor_token = login_user(client, "auditor1@breachwyre.com", "TeamUser#2026!")["token"]

    # Requester A submits an approved scope and creates a case with evidence
    scope_a = create_and_approve_scope(client, req_a["token"], admin_token)
    create_case = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req_a['token']}"},
        json={
            "title": "Portal Pentest",
            "description": "Assess staging.example.com for OWASP Top 10 issues.",
            "service_type": "Web & App Pentest",
            "target_scope": "staging.example.com",
            "scope_attestation_id": scope_a["id"],
            "fileName": "notes.txt",
            "evidenceContent": "Initial recon log line",
        },
    )
    assert create_case.status_code == 200, create_case.text
    case_id = create_case.json()["request_id"]
    att_id = create_case.json()["case"]["attachments"][0]["id"]

    # Assign case specifically to Responder 1
    resp1_id = [m["id"] for m in client.get("/api/admin/team", headers={"Authorization": f"Bearer {admin_token}"}).json() if m["email"] == "resp1@breachwyre.com"][0]
    assign_resp = client.post(
        f"/api/cases/{case_id}/assign",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={"specialist_id": resp1_id},
    )
    assert assign_resp.status_code == 200

    # IDOR checks: Requester B cannot read case, view attachment, verify attachment, or read/post messages
    assert client.get(f"/api/cases/{case_id}", headers={"Authorization": f"Bearer {req_b['token']}"}).status_code == 403
    assert client.get(f"/api/attachments/{att_id}", headers={"Authorization": f"Bearer {req_b['token']}"}).status_code == 403
    assert client.post(f"/api/attachments/{att_id}/verify", headers={"Authorization": f"Bearer {req_b['token']}"}).status_code == 403
    assert client.get(f"/api/cases/{case_id}/messages", headers={"Authorization": f"Bearer {req_b['token']}"}).status_code == 403
    assert client.post(
        f"/api/cases/{case_id}/messages",
        headers={"Authorization": f"Bearer {req_b['token']}"},
        json={"content": "IDOR probe"},
    ).status_code == 403

    # Unassigned Responder 2 is also rejected with 403
    assert client.get(f"/api/cases/{case_id}", headers={"Authorization": f"Bearer {resp2_token}"}).status_code == 403
    assert client.patch(
        f"/api/cases/{case_id}/stage",
        headers={"Authorization": f"Bearer {resp2_token}"},
        json={"status": "In Progress"},
    ).status_code == 403

    # Auditor can READ cases, audit logs, and team data, but CANNOT mutate cases, scopes, findings, or chat
    assert client.get("/api/audit-logs", headers={"Authorization": f"Bearer {auditor_token}"}).status_code == 200
    assert client.get(f"/api/cases/{case_id}", headers={"Authorization": f"Bearer {auditor_token}"}).status_code == 200
    assert client.patch(
        f"/api/cases/{case_id}/stage",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={"status": "Resolved"},
    ).status_code == 403
    assert client.post(
        f"/api/cases/{case_id}/findings",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={
            "title": "Test finding",
            "severity": "Low",
            "description": "Auditor should not be able to write findings.",
            "recommendation": "Apply standard access controls.",
        },
    ).status_code == 403
    assert client.post(
        f"/api/cases/{case_id}/messages",
        headers={"Authorization": f"Bearer {auditor_token}"},
        json={"content": "Auditor cannot post"},
    ).status_code == 403
    assert client.post(
        f"/api/scopes/{scope_a['id']}/approve",
        headers={"Authorization": f"Bearer {auditor_token}"},
    ).status_code == 403

    # Requester cannot read audit logs or admin endpoints
    assert client.get("/api/audit-logs", headers={"Authorization": f"Bearer {req_a['token']}"}).status_code == 403
    assert client.get("/api/admin/cases", headers={"Authorization": f"Bearer {resp1_token}"}).status_code == 403

    # Assigned Responder 1 CAN read and update stage
    assert client.patch(
        f"/api/cases/{case_id}/stage",
        headers={"Authorization": f"Bearer {resp1_token}"},
        json={"status": "In Progress"},
    ).status_code == 200

    # Responder 1 logs a finding; Requester A can mark Fixed, but CANNOT mark Verified (403)
    f_resp = client.post(
        f"/api/cases/{case_id}/findings",
        headers={"Authorization": f"Bearer {resp1_token}"},
        json={
            "title": "Exposed Debug Endpoint",
            "severity": "Medium",
            "description": "Debug route returned internal runtime metadata.",
            "recommendation": "Disable debug routes in production builds.",
        },
    )
    assert f_resp.status_code == 200
    finding_id = f_resp.json()["finding"]["id"]
    assert client.patch(
        f"/api/findings/{finding_id}",
        headers={"Authorization": f"Bearer {req_a['token']}"},
        json={"status": "Verified"},
    ).status_code == 403
    assert client.patch(
        f"/api/findings/{finding_id}",
        headers={"Authorization": f"Bearer {req_a['token']}"},
        json={"status": "Fixed"},
    ).status_code == 200


def test_rate_limiting_and_structured_errors(client_env, monkeypatch):
    client = client_env["client"]
    rate_limiter = client_env["rate_limiter"]
    rate_limiter.reset()
    monkeypatch.setattr(cfg, "RATE_LIMIT_AUTH_MAX", 3)

    # First 3 requests succeed or return 401; 4th triggers structured 429
    for _ in range(3):
        r = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrongpassword"})
        assert r.status_code == 401
        err = r.json()["error"]
        assert err["code"] == "UNAUTHORIZED"
        assert "traceback" not in r.text.lower()

    r4 = client.post("/api/auth/login", json={"email": "nobody@example.com", "password": "wrongpassword"})
    assert r4.status_code == 429
    assert "Retry-After" in r4.headers
    assert r4.json()["error"]["code"] == "RATE_LIMIT_EXCEEDED"

    # Unhandled internal error never leaks stack trace or SQL strings
    rate_limiter.reset()
    monkeypatch.setattr(cfg, "RATE_LIMIT_API_MAX", 120)
    app = client_env["app"]

    @app.get("/api/__test_crash")
    def _boom():
        raise RuntimeError("SELECT * FROM secret_internal_table -- stack leak check")

    from fastapi.testclient import TestClient

    with TestClient(app, raise_server_exceptions=False) as non_raising_client:
        crash_resp = non_raising_client.get("/api/__test_crash")
        assert crash_resp.status_code == 500
        body = crash_resp.json()
        assert body["error"]["code"] == "INTERNAL_ERROR"
        assert "secret_internal_table" not in crash_resp.text
        assert "Traceback" not in crash_resp.text
