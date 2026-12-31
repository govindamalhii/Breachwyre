# BreachWyre — FYP Security Architecture, STRIDE Analysis & Limitations

## 1. System Overview & Academic / Demo Scope
BreachWyre is an academic Final Year Project (FYP) prototype for scoped cybersecurity assessment and incident triage coordination consisting of:
- **Web Frontend:** React + Vite + Tailwind CSS (`breachwyre-frontend/`)
- **Native Android App:** Flutter + Material UI (`breachwyre-mobile/`) featuring animated readiness gauges, Hero transitions, SHA-256 verification dialogs, War Room WebSocket sync, CISA KEV offline cache state, and a 5-language AI Guide Bot
- **Backend API & War Room:** Python FastAPI + SQLAlchemy (`breachwyre-backend/`), supporting PostgreSQL (`psycopg2`) in production and SQLite in local/test runs
- **Evidence Object Store:** Isolated server-side directory (`EVIDENCE_STORAGE_DIR`) separated from SQL metadata and unauthenticated static mounts
- **Threat Intelligence:** Hardened US CISA Known Exploited Vulnerabilities (KEV) ingestion worker with DB persistence and an explicit **Offline / Fallback Cache** UI state

> **Academic / Demo Scope:** BreachWyre is not an incorporated legal services entity or commercial managed SOC. Live assessments or incident triage engagements must only target systems for which the requester holds explicit written authorization and an operator-approved **Scope Attestation** record.

---

## 2. Role-Based Access Control (RBAC) & Scope Guardrails

| Role | Privileges | Restrictions / IDOR Controls |
|------|------------|------------------------------|
| `requester` | Create scope attestations, create cases inside own approved scopes, view/verify own attachments, mark findings `Fixed`, chat in own cases | Cannot self-escalate (`admin`/`auditor` blocked with `403` on `/api/auth/register`); cannot access other requesters' cases, scopes, attachments, or WS rooms (`403` / WS `1008`) |
| `responder` | View and update stage/findings/chat **only** on assigned cases after admin account approval | Unapproved accounts blocked (`403`); unassigned cases rejected (`403` / WS `1008`) |
| `auditor` | Read-only oversight across cases, scopes, team roster, audit logs, and hash-chain verification | Blocked (`403` / WS `FORBIDDEN`) from mutating stages, findings, scopes, team accounts, or sending chat state |
| `admin` | Full operational control: approve responders, approve/revoke scopes, assign cases, manage team, trigger threat-feed sync | All sensitive actions recorded in append-only `audit_logs` |

### Target Ownership & Scope Attestation Guardrails (`app/services/scope.py`, `app/routers/scopes.py`)
Before creating a case (`POST /api/cases`) or starting/advancing an active assessment (`PATCH /api/cases/{id}/stage` into `Triaged`, `In Progress`, or `Verification`), the backend enforces:
1. A linked `ScopeAttestation` owned by the requester (or admin) with `attested_by_requester = True`.
2. Validated non-loopback/non-link-local/non-metadata domain or IP/CIDR allowlist (`127.0.0.0/8`, `169.254.0.0/16` blocked).
3. Explicit operator (`admin`) approval (`operator_approved = True`), non-revocation (`revoked = False`), and unexpired `expires_at`.
4. Syntactic verification that the requested `target_scope` falls within `allowed_domains` or `allowed_ips`.

---

## 3. STRIDE Threat Model & Mitigations

| STRIDE Category | Threat Scenario | Implemented Mitigation |
|-----------------|-----------------|------------------------|
| **Spoofing** | Forged JWTs, unauthenticated WebSocket handshakes, or self-registration as `admin`/`auditor` | HMAC-SHA256 JWT verification (`app/core/security.py`), WS handshake rejection (`1008`), and explicit `403` block on `admin`/`auditor` self-registration (`app/routers/auth.py`). |
| **Tampering** | Altering or deleting audit trails; modifying stored evidence files post-upload | Append-only `audit_logs` protected by SQLAlchemy `before_flush` guard, SQLite/PostgreSQL `BEFORE UPDATE OR DELETE` triggers (`app/models/database.py`), and SHA-256 hash chaining (`app/services/audit.py`). Evidence bytes hashed server-side and verified via `GET/POST /api/attachments/{id}/verify`. |
| **Repudiation** | Disputing who approved scope, changed stage, uploaded/verified evidence, or failed auth | Every auth event, scope approval/revocation, case mutation, evidence upload/verification, and WS rejection writes an `AuditLog` entry capturing `actor_id`, `actor_role`, `action`, `resource_type`, `resource_id`, `ip_address`, `user_agent`, and UTC timestamp. |
| **Information Disclosure** | IDOR across cases/attachments/chats, SQL/stack trace leaks, leaked secrets/PII in logs, public upload exposure | Centralized `can_access_case` IDOR enforcement (`403`), structured JSON error envelopes (`app/core/errors.py`), isolated `EVIDENCE_STORAGE_DIR` (not mounted on `/api/uploads`), and pre-storage regex + Luhn PII/secret redaction on text/log attachments (`app/services/redaction.py`). |
| **Denial of Service** | Credential stuffing, API flooding, oversized WS frames, upstream CISA KEV outage | Sliding-window per-user/per-IP rate limiter (`app/core/rate_limit.py`, returning `429` + `Retry-After`), `MAX_WS_FRAME_BYTES` / `MAX_WS_TEXT_CHARS` bounds (`app/routers/chat.py`), and CISA KEV retry/backoff + DB stale-cache fallback (`app/services/threat_intel.py`). |
| **Elevation of Privilege** | Unapproved responder login, auditor attempting writes, requester approving own scope | Approval gate (`is_approved`) on login/JWT validation, strict `require_roles(...)` checks, and `can_access_case(..., write=True)` separating read-only `auditor` access from mutations. |

---

## 4. Honest Limitations & Assumptions (For FYP Defense)
1. **Post-Upload Integrity vs. Pre-Upload Authenticity & Legal Admissibility:** Server-side SHA-256 digests provide **tamper-evident post-upload integrity** (confirming an artifact has not changed after server ingestion). They do **not** prove pre-upload authenticity (whether a client endpoint altered a log before upload), device/endpoint clock trust, or legal/court admissibility.
2. **Server Clock & Hash-Chain Trust Model:** Audit timestamps rely on the host server's UTC clock (assumed NTP-synced) rather than an external RFC 3161 TSA. Database triggers and the `audit_logs` hash chain detect row-level tampering by application bugs or standard SQL accounts, but cannot prevent a host-root / DBA superuser from dropping triggers and rewriting the entire chain offline.
3. **Regex-Based PII/Secret Redaction:** `redact_artifact_bytes` performs deterministic pattern + Luhn matching on UTF-8 text/log files only. It does **not** redact text inside images/PDFs/archives and does not claim 100% DLP recall on bespoke tokens.
4. **Syntactic Scope Verification Only:** Scope checks verify ownership attestation, admin approval, expiry, and allowlist membership (`domain`/CIDR), not live DNS TXT challenge-response or BGP/AS ownership verification.
5. **Process-Local Rate Limiter & WebSocket Fanout:** `SlidingWindowRateLimiter` and `ConnectionManager` operate in process memory; multi-worker horizontal scaling requires backing both with Redis.
6. **Optional VirusTotal Lookup:** Hash/IP reputation enrichment requires an external `VT_API_KEY`; without it, attachment checks record SHA-256 and local indicator notes only.

---

## 5. Out-of-Scope / Future Work
- Real-money escrow, invoicing, Stripe checkout, or payment gateway integrations.
- Unverified marketing claims (e.g., "certified/vetted specialist" guarantees, SLAs, or manual SOC credential vetting pipelines).
- Fine-tuned SecBERT / transformer ML triage (current triage is deterministic keyword/rule classification).
- Automated Docker malware sandboxing / binary detonation containers (`Cuckoo`, `tshark`, `YARA`, `Sigma`).
- Merkle-tree distributed notarization, blind `xterm.js` terminal proxies, multi-region HA clustering, and hardware HSM / external RFC 3161 timestamping.

---

## 6. Verification & Reproducible Benchmarks
- **Integration Tests (`breachwyre-backend/tests/`):**
  ```powershell
  cd breachwyre-backend
  py -m pytest -v
  ```
  Covers RBAC/IDOR (`403` + WS `1008`), privilege escalation blocking, rate limiting (`429`), structured errors, scope attestation guardrails, `audit_logs` ORM + DB-trigger immutability, hash-chain verification, SHA-256 tamper detection, text/log redaction, WS `last_seq` backfill, and CISA KEV retry + stale-cache fallback.
- **Benchmark Harness (`breachwyre-backend/benchmarks/run_benchmarks.py`):**
  ```powershell
  cd breachwyre-backend
  py benchmarks/run_benchmarks.py
  ```
  Outputs JSON metrics for WebSocket delivery latency (`mean`, `p50`, `p95`, `p99`), 25-message reconnect backfill latency, and exact SQLAlchemy query counts per endpoint under a 25-case dataset.
