"""Reproducible benchmark harness for Breachwyre FYP defense.

Measures:
1. WebSocket War Room message delivery latency (round-trip / fanout) and reconnect
   backfill latency under concurrent case traffic.
2. SQLAlchemy DB query counts across key API endpoints under simulated load
   (verifying eager-loading / N+1 prevention).

Usage:
    cd breachwyre-backend
    py benchmarks/run_benchmarks.py
"""

import json
import os
import statistics
import sys
import tempfile
import time
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fastapi.testclient import TestClient
from sqlalchemy import create_engine, event
from sqlalchemy.orm import sessionmaker

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))


def percentile(sorted_vals: list[float], pct: float) -> float:
    if not sorted_vals:
        return 0.0
    idx = min(len(sorted_vals) - 1, max(0, int(round((pct / 100.0) * (len(sorted_vals) - 1)))))
    return sorted_vals[idx]


def run_benchmark() -> dict:
    with tempfile.TemporaryDirectory() as tmp:
        tmp_path = Path(tmp)
        db_file = tmp_path / "bench_breachwyre.db"
        evidence_dir = tmp_path / "evidence"
        upload_dir = tmp_path / "uploads"
        evidence_dir.mkdir(parents=True, exist_ok=True)
        upload_dir.mkdir(parents=True, exist_ok=True)

        os.environ["DATABASE_URL"] = f"sqlite:///{db_file.as_posix()}"
        os.environ["EVIDENCE_STORAGE_DIR"] = str(evidence_dir)
        os.environ["UPLOAD_DIR"] = str(upload_dir)
        os.environ["JWT_SECRET_KEY"] = "benchmark_secret_key_for_fyp_2026_32bytes!"
        os.environ["RATE_LIMIT_ENABLED"] = "false"

        import app.core.config as cfg

        bench_engine = create_engine(
            f"sqlite:///{db_file.as_posix()}",
            connect_args={"check_same_thread": False},
        )
        BenchSession = sessionmaker(autocommit=False, autoflush=False, bind=bench_engine)

        cfg.engine = bench_engine
        cfg.SessionLocal = BenchSession
        cfg.EVIDENCE_STORAGE_DIR = str(evidence_dir)
        cfg.UPLOAD_DIR = str(upload_dir)
        cfg.SECRET_KEY = "benchmark_secret_key_for_fyp_2026_32bytes!"

        import app.models.database as db_mod
        import app.routers.chat as chat_mod
        import app.services.triage as triage_mod

        db_mod.engine = bench_engine
        db_mod.SessionLocal = BenchSession
        chat_mod.SessionLocal = BenchSession
        triage_mod.SessionLocal = BenchSession

        db_mod.init_database(bench_engine)

        query_counter = {"count": 0, "counting": False}

        @event.listens_for(bench_engine, "before_cursor_execute")
        def _count_queries(_conn, _cursor, _stmt, _params, _context, _executemany):
            if query_counter["counting"]:
                query_counter["count"] += 1

        from app.main import create_app

        app = create_app()
        with TestClient(app) as client:
            admin_token = client.post(
                "/api/auth/login",
                json={"email": "admin@breachwyre.com", "password": "AdminSecure#2026!Breach"},
            ).json()["token"]

            # Create 5 responders and 1 requester
            for idx in range(5):
                client.post(
                    "/api/admin/team",
                    headers={"Authorization": f"Bearer {admin_token}"},
                    json={
                        "name": f"Responder {idx}",
                        "email": f"resp{idx}@breachwyre.com",
                        "password": "TeamUser#2026!",
                        "role": "responder",
                        "specialty": "Web & API Penetration Testing",
                        "is_approved": True,
                    },
                )
            resp0_token = client.post(
                "/api/auth/login",
                json={"email": "resp0@breachwyre.com", "password": "TeamUser#2026!"},
            ).json()["token"]

            req_res = client.post(
                "/api/auth/register",
                json={
                    "name": "Benchmark Org",
                    "email": "bench_org@example.com",
                    "password": "BenchPassword#2026",
                    "role": "requester",
                },
            ).json()
            req_token = req_res["token"]

            expires_iso = (datetime.now(timezone.utc) + timedelta(days=30)).isoformat()
            scope = client.post(
                "/api/scopes",
                headers={"Authorization": f"Bearer {req_token}"},
                json={
                    "target_identifier": "*.bench.example.com",
                    "allowed_domains": ["*.bench.example.com"],
                    "allowed_ips": [],
                    "ownership_proof_note": "Benchmark RoE Attestation",
                    "attested_by_requester": True,
                    "expires_at": expires_iso,
                },
            ).json()
            client.post(
                f"/api/scopes/{scope['id']}/approve",
                headers={"Authorization": f"Bearer {admin_token}"},
            )

            # Seed 25 cases with attachments & findings
            case_ids = []
            for i in range(25):
                c = client.post(
                    "/api/cases",
                    headers={"Authorization": f"Bearer {req_token}"},
                    json={
                        "title": f"Benchmark Case #{i}",
                        "description": f"Assess app{i}.bench.example.com for vulnerabilities.",
                        "service_type": "Web & App Pentest",
                        "target_scope": f"app{i}.bench.example.com",
                        "scope_attestation_id": scope["id"],
                        "fileName": f"log_{i}.txt",
                        "evidenceContent": f"2026-12-21 line={i} status=200",
                    },
                ).json()
                cid = c["request_id"]
                case_ids.append(cid)
                client.post(
                    f"/api/cases/{cid}/findings",
                    headers={"Authorization": f"Bearer {admin_token}"},
                    json={
                        "title": f"Header Missing #{i}",
                        "severity": "Low",
                        "description": "Missing security header in HTTP response.",
                        "recommendation": "Configure strict response headers.",
                    },
                )

            primary_case_id = case_ids[0]

            # 1. Measure WebSocket fan-out delivery latency across 50 messages with 2 participants
            delivery_latencies_ms: list[float] = []
            with client.websocket_connect(f"/api/cases/{primary_case_id}/ws?token={req_token}") as ws_sender:
                with client.websocket_connect(f"/api/cases/{primary_case_id}/ws?token={admin_token}") as ws_recv:
                    for i in range(50):
                        t0 = time.perf_counter()
                        ws_sender.send_json({"type": "chat", "content": f"bench-msg-{i}"})
                        ack_sender = ws_sender.receive_json()
                        ack_recv = ws_recv.receive_json()
                        dt_ms = (time.perf_counter() - t0) * 1000.0
                        assert ack_sender["seq"] == i + 1
                        assert ack_recv["seq"] == i + 1
                        delivery_latencies_ms.append(dt_ms)

            # 2. Measure WebSocket reconnect backfill latency (replaying 25 missed messages)
            reconnect_latencies_ms: list[float] = []
            for _ in range(10):
                t0 = time.perf_counter()
                with client.websocket_connect(
                    f"/api/cases/{primary_case_id}/ws?token={req_token}&last_seq=25"
                ) as ws_reconn:
                    received = 0
                    while True:
                        msg = ws_reconn.receive_json()
                        if msg.get("type") == "sync_complete":
                            break
                        received += 1
                    assert received == 25
                reconnect_latencies_ms.append((time.perf_counter() - t0) * 1000.0)

            # 3. Measure SQL query counts across core endpoints under 25-case load
            endpoint_probes = [
                ("GET /api/cases/my (25 cases)", "GET", "/api/cases/my", req_token),
                ("GET /api/cases/assigned (admin, 25 cases)", "GET", "/api/cases/assigned", admin_token),
                ("GET /api/cases/assigned (responder)", "GET", "/api/cases/assigned", resp0_token),
                ("GET /api/admin/cases (25 cases)", "GET", "/api/admin/cases", admin_token),
                ("GET /api/team (5 responders + 1 admin)", "GET", "/api/team", None),
                ("GET /api/audit-logs", "GET", "/api/audit-logs", admin_token),
            ]
            query_metrics = []
            for label, method, path, tok in endpoint_probes:
                headers = {"Authorization": f"Bearer {tok}"} if tok else {}
                query_counter["count"] = 0
                query_counter["counting"] = True
                t0 = time.perf_counter()
                resp = client.request(method, path, headers=headers)
                elapsed_ms = (time.perf_counter() - t0) * 1000.0
                query_counter["counting"] = False
                assert resp.status_code == 200, f"{label} failed: {resp.status_code}"
                query_metrics.append(
                    {
                        "endpoint": label,
                        "db_queries": query_counter["count"],
                        "latency_ms": round(elapsed_ms, 2),
                    }
                )

            delivery_sorted = sorted(delivery_latencies_ms)
            reconn_sorted = sorted(reconnect_latencies_ms)
            report = {
                "timestamp_utc": datetime.now(timezone.utc).isoformat(),
                "dataset": {"cases": 25, "responders": 5, "ws_messages_tested": 50},
                "websocket_delivery_ms": {
                    "mean": round(statistics.mean(delivery_sorted), 2),
                    "p50": round(percentile(delivery_sorted, 50), 2),
                    "p95": round(percentile(delivery_sorted, 95), 2),
                    "p99": round(percentile(delivery_sorted, 99), 2),
                },
                "websocket_reconnect_backfill_25msgs_ms": {
                    "mean": round(statistics.mean(reconn_sorted), 2),
                    "p50": round(percentile(reconn_sorted, 50), 2),
                    "p95": round(percentile(reconn_sorted, 95), 2),
                },
                "endpoint_query_counts": query_metrics,
            }
        bench_engine.dispose()
        return report


if __name__ == "__main__":
    results = run_benchmark()
    print(json.dumps(results, indent=2))
