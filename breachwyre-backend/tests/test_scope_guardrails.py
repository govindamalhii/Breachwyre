"""Integration tests for target ownership & pentest scope attestation guardrails."""

from tests.helpers import (
    create_and_approve_scope,
    future_iso,
    login_user,
    past_iso,
    provision_team_user,
    register_requester,
)


def test_scope_attestation_required_and_enforced(client_env):
    client = client_env["client"]
    admin_token = login_user(client, "admin@breachwyre.com", "AdminSecure#2026!Breach")["token"]
    req = register_requester(client, "Scope Owner", "owner@example.com")
    other = register_requester(client, "Other Requester", "other@example.com")
    provision_team_user(client, admin_token, name="Resp", email="resp@breachwyre.com", role="responder")
    resp_token = login_user(client, "resp@breachwyre.com", "TeamUser#2026!")["token"]

    # 1. Missing attestation fields fail validation (422)
    r_missing = client.post(
        "/api/scopes",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "target_identifier": "127.0.0.1",
            "allowed_domains": [],
            "allowed_ips": ["127.0.0.1"],
            "ownership_proof_note": "Loopback test should be rejected",
            "attested_by_requester": True,
            "expires_at": future_iso(3),
        },
    )
    assert r_missing.status_code == 400

    # 2. Expired timestamp on creation is rejected
    r_past = client.post(
        "/api/scopes",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "target_identifier": "app.example.com",
            "allowed_domains": ["app.example.com"],
            "allowed_ips": [],
            "ownership_proof_note": "Signed authorization memo",
            "attested_by_requester": True,
            "expires_at": past_iso(1),
        },
    )
    assert r_past.status_code == 400

    # 3. Unapproved scope cannot be used to create a case
    pending = client.post(
        "/api/scopes",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "target_identifier": "app.example.com",
            "allowed_domains": ["*.example.com"],
            "allowed_ips": ["203.0.113.0/24"],
            "ownership_proof_note": "DNS TXT verification token bw-verify-1234",
            "attested_by_requester": True,
            "expires_at": future_iso(5),
        },
    )
    assert pending.status_code == 200
    pending_id = pending.json()["id"]

    case_unapproved = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "description": "Pentest staging portal for XSS and auth bypass.",
            "service_type": "Web & App Pentest",
            "target_scope": "staging.example.com",
            "scope_attestation_id": pending_id,
        },
    )
    assert case_unapproved.status_code == 403
    assert "operator" in case_unapproved.json()["error"]["message"].lower()

    # 4. Non-admin cannot approve a scope
    assert client.post(
        f"/api/scopes/{pending_id}/approve",
        headers={"Authorization": f"Bearer {req['token']}"},
    ).status_code == 403

    # 5. Admin approves scope -> target inside allowlist succeeds, outside fails
    assert client.post(
        f"/api/scopes/{pending_id}/approve",
        headers={"Authorization": f"Bearer {admin_token}"},
    ).status_code == 200

    # Another requester cannot borrow someone else's approved scope
    other_attempt = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {other['token']}"},
        json={
            "description": "Attempt to hijack another user's scope attestation.",
            "service_type": "Web & App Pentest",
            "target_scope": "staging.example.com",
            "scope_attestation_id": pending_id,
        },
    )
    assert other_attempt.status_code == 403

    # Target outside allowlist rejected with 403
    out_of_scope = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "description": "Out-of-scope domain test",
            "service_type": "Web & App Pentest",
            "target_scope": "unrelated-victim.org",
            "scope_attestation_id": pending_id,
        },
    )
    assert out_of_scope.status_code == 403

    # Target inside CIDR IP allowlist succeeds
    in_scope_ip = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req['token']}"},
        json={
            "description": "Scoped external IP pentest",
            "service_type": "Web & App Pentest",
            "target_scope": "203.0.113.42",
            "scope_attestation_id": pending_id,
        },
    )
    assert in_scope_ip.status_code == 200
    case_id = in_scope_ip.json()["request_id"]

    # 6. Revoking scope immediately blocks starting/advancing active assessment
    revoke_resp = client.post(
        f"/api/scopes/{pending_id}/revoke",
        headers={"Authorization": f"Bearer {admin_token}"},
    )
    assert revoke_resp.status_code == 200

    start_after_revoke = client.patch(
        f"/api/cases/{case_id}/stage",
        headers={"Authorization": f"Bearer {resp_token}"},
        json={"status": "In Progress"},
    )
    assert start_after_revoke.status_code == 403

    # 7. Admin creating a scope receives automatic operator approval for 1-step admin case creation
    admin_scope = client.post(
        "/api/scopes",
        headers={"Authorization": f"Bearer {admin_token}"},
        json={
            "target_identifier": "admin-target.example.org",
            "allowed_domains": ["admin-target.example.org"],
            "allowed_ips": [],
            "ownership_proof_note": "Operator direct assessment scope",
            "attested_by_requester": True,
            "expires_at": future_iso(7),
        },
    )
    assert admin_scope.status_code == 200
    assert admin_scope.json()["operator_approved"] is True
    assert admin_scope.json()["approved_by_id"] is not None
