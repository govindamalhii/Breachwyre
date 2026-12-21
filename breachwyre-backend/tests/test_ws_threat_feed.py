"""Integration tests for War Room WebSockets (auth, IDOR, backfill, validation) & CISA KEV resilience."""

import pytest
from starlette.websockets import WebSocketDisconnect

from app.core import config as cfg
from app.models.database import ThreatAdvisory
from app.services.threat_intel import ingest_cisa_kev, reset_memory_cache
from tests.helpers import create_and_approve_scope, login_user, provision_team_user, register_requester


def test_websocket_auth_idor_validation_and_backfill(client_env):
    client = client_env["client"]
    admin_token = login_user(client, "admin@breachwyre.com", "AdminSecure#2026!Breach")["token"]
    req_a = register_requester(client, "WS Owner", "ws_owner@example.com")
    req_b = register_requester(client, "WS Outsider", "ws_outsider@example.com")
    provision_team_user(client, admin_token, name="Auditor", email="ws_auditor@breachwyre.com", role="auditor")
    auditor_token = login_user(client, "ws_auditor@breachwyre.com", "TeamUser#2026!")["token"]

    scope = create_and_approve_scope(client, req_a["token"], admin_token)
    case_resp = client.post(
        "/api/cases",
        headers={"Authorization": f"Bearer {req_a['token']}"},
        json={
            "description": "WS test case on staging.example.com",
            "service_type": "Incident Triage",
            "target_scope": "staging.example.com",
            "scope_attestation_id": scope["id"],
        },
    )
    case_id = case_resp.json()["request_id"]

    # 1. Missing/invalid token rejected with 1008
    with pytest.raises(WebSocketDisconnect) as exc_unauth:
        with client.websocket_connect(f"/api/cases/{case_id}/ws"):
            pass
    assert exc_unauth.value.code == 1008

    # 2. Outsider (IDOR) rejected with 1008
    with pytest.raises(WebSocketDisconnect) as exc_idor:
        with client.websocket_connect(f"/api/cases/{case_id}/ws?token={req_b['token']}"):
            pass
    assert exc_idor.value.code == 1008

    # 3. Authorized owner sends two messages over WS and validates error handling on bad type/oversize
    with client.websocket_connect(f"/api/cases/{case_id}/ws?token={req_a['token']}") as ws:
        ws.send_json({"type": "ping"})
        assert ws.receive_json() == {"type": "pong"}

        ws.send_json({"type": "unknown_type", "content": "hi"})
        err_msg = ws.receive_json()
        assert err_msg["type"] == "error"
        assert err_msg["code"] == "UNSUPPORTED_TYPE"

        ws.send_json({"type": "chat", "content": "Message one"})
        m1 = ws.receive_json()
        assert m1["seq"] == 1
        assert m1["content"] == "Message one"

        # Send oversize text exceeding MAX_WS_TEXT_CHARS
        ws.send_json({"type": "chat", "content": "A" * (cfg.MAX_WS_TEXT_CHARS + 50)})
        err_size = ws.receive_json()
        assert err_size["type"] == "error"
        assert err_size["code"] == "VALIDATION_ERROR"

    # Send a second message via REST fallback while WS is disconnected
    rest_msg = client.post(
        f"/api/cases/{case_id}/messages",
        headers={"Authorization": f"Bearer {req_a['token']}"},
        json={"content": "Message two while offline"},
    )
    assert rest_msg.status_code == 200
    assert rest_msg.json()["seq"] == 2

    # 4. Reconnect with last_seq=1 automatically backfills seq=2
    with client.websocket_connect(f"/api/cases/{case_id}/ws?token={req_a['token']}&last_seq=1") as ws_reconn:
        backfilled = ws_reconn.receive_json()
        assert backfilled["type"] == "chat"
        assert backfilled["seq"] == 2
        assert backfilled["content"] == "Message two while offline"
        done_marker = ws_reconn.receive_json()
        assert done_marker == {"type": "sync_complete", "latest_seq": 2}

    # 5. Auditor can connect read-only for sync, but cannot send chat messages
    with client.websocket_connect(f"/api/cases/{case_id}/ws?token={auditor_token}") as ws_aud:
        ws_aud.send_json({"type": "chat", "content": "Auditor write attempt"})
        aud_err = ws_aud.receive_json()
        assert aud_err["type"] == "error"
        assert aud_err["code"] == "FORBIDDEN"


def test_cisa_kev_retry_upsert_and_stale_cache_fallback(client_env, monkeypatch):
    SessionLocal = client_env["SessionLocal"]
    client = client_env["client"]
    reset_memory_cache()

    class FakeResp:
        def __init__(self, status_code, data):
            self.status_code = status_code
            self._data = data

        def json(self):
            return self._data

    attempts = {"count": 0}
    valid_payload = {
        "catalogVersion": "2026.12.21",
        "vulnerabilities": [
            {
                "cveID": "CVE-2026-9999",
                "vulnerabilityName": "Example Gateway Command Injection",
                "vendorProject": "ExampleVendor",
                "product": "Gateway",
                "dateAdded": "2026-12-20",
            },
            {
                # Malformed entry should be skipped cleanly without crashing ingestion
                "cveID": "INVALID-CVE",
                "vulnerabilityName": "",
                "dateAdded": "bad-date",
            },
        ],
    }

    def flaky_fetcher(_url, headers=None, timeout=6.0):
        attempts["count"] += 1
        if attempts["count"] < 3:
            return FakeResp(503, {})
        return FakeResp(200, valid_payload)

    db = SessionLocal()
    try:
        res1 = ingest_cisa_kev(db, fetcher=flaky_fetcher, backoff_base=0.01, sleeper=lambda _s: None)
        assert res1["status"] == "ok"
        assert attempts["count"] == 3
        assert res1["upserted"] == 1
        assert res1["skipped_invalid"] == 1

        # Idempotent re-ingest updates existing row without duplicating CVE
        attempts["count"] = 2
        res2 = ingest_cisa_kev(db, fetcher=flaky_fetcher, backoff_base=0.01, sleeper=lambda _s: None)
        assert res2["status"] == "ok"
        assert db.query(ThreatAdvisory).filter(ThreatAdvisory.cve_id == "CVE-2026-9999").count() == 1
    finally:
        db.close()

    # Now simulate total CISA outage on GET /api/threat-intel -> stale DB cache still serves CVE-2026-9999
    reset_memory_cache()
    monkeypatch.setattr("app.services.threat_intel.app_config.CISA_KEV_CACHE_TTL_SEC", 0)

    def broken_get(*_args, **_kwargs):
        raise RuntimeError("Simulated CISA upstream outage")

    monkeypatch.setattr("app.services.threat_intel.requests.get", broken_get)
    feed_resp = client.get("/api/threat-intel")
    assert feed_resp.status_code == 200
    assert feed_resp.headers.get("X-Threat-Feed-Status") == "stale-cache"
    cves = [item["cve"] for item in feed_resp.json()]
    assert "CVE-2026-9999" in cves
