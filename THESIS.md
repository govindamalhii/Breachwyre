# Breachwyre Technical Whitepaper & Conceptual Architecture Notes

> **Status & Scope Notice:** This document preserves the long-term architectural vision explored during the Breachwyre project. **Only the core FastAPI + React + PostgreSQL/SQLite coordination platform documented in [ARCHITECTURE_FYP.md](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/ARCHITECTURE_FYP.md) and [README.md](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/README.md) is implemented in this repository.** Real-money escrow, payment gateways, smart contracts, third-party criminal background/SOC vetting, malware detonation sandboxes, and SecBERT ML models are **Out of Scope / Future Work** and are **not** active in the codebase.

> **Academic / Demo Scope:** Breachwyre is an academic Final Year Project (FYP) prototype. It is not an incorporated legal services entity or commercial managed SOC. Live testing or triage workflows require explicit written authorization and an administrator-approved **Scope Attestation** record.

---

## 1. Implemented Technical Architecture (Current Codebase)

The implemented system in `breachwyre-backend/` and `breachwyre-frontend/` provides:

```mermaid
graph TB
    subgraph ClientLayer["Client Layer (React + Vite + Tailwind CSS)"]
        UI["Vite + React SPA"]
        WSC["Authenticated WebSocket Client (seq Backfill)"]
        KEV["CISA KEV Feed + Offline Fallback Cache"]
    end

    subgraph APILayer["FastAPI Gateway (breachwyre-backend)"]
        AUTH["JWT + bcrypt 4-Role RBAC (admin, responder, requester, auditor)"]
        SCOPE["Scope Attestation & Allowlist Guardrails"]
        ROUTER["REST & WebSocket Multiplexer"]
        POOL["SQLAlchemy Pooler (pool_pre_ping=True)"]
        LIMIT["Sliding-Window Rate Limiter & Structured Errors"]
    end

    subgraph DataLayer["Persistence & Isolated Object Storage"]
        DB[(PostgreSQL / SQLite + Immutable audit_logs Triggers)]
        EVID["Isolated Evidence Object Directory (EVIDENCE_STORAGE_DIR)"]
        CISA["CISA KEV Persistent Cache + Backoff Worker"]
    end

    UI -->|HTTPS / JSON| LIMIT
    LIMIT --> AUTH
    AUTH --> SCOPE
    WSC <-->|WS / WSS + last_seq| ROUTER
    ROUTER --> POOL
    POOL --> DB
    ROUTER --> EVID
    ROUTER --> CISA
```

### 1.1 Authenticated Real-Time War Rooms (`app/routers/chat.py`)
- **JWT Handshake & Authorization:** Connections to `/api/cases/{request_id}/ws` require a valid JWT (`token` query parameter, `Authorization` header, or `Sec-WebSocket-Protocol` bearer subprotocol) and pass `can_access_case(user, case)`. Unauthorized or cross-tenant IDOR attempts close immediately with `WS_1008_POLICY_VIOLATION`.
- **Sequence-Indexed Reconnect Backfill:** Each persisted `CaseMessage` carries a per-case monotonic `seq`. Reconnecting with `last_seq` replays missed messages cleanly, and `POST /api/cases/{request_id}/messages` provides an HTTP fallback when proxies interrupt WebSockets.
- **Payload Validation:** Rejects non-JSON frames, unsupported message types, oversized text (`MAX_WS_TEXT_CHARS`), oversized frames (`MAX_WS_FRAME_BYTES`), and `auditor` write attempts.

### 1.2 Isolated Evidence Storage & Tamper-Evident Post-Upload Integrity (`app/services/storage.py`)
- **Metadata / Object Separation:** SQL stores only attachment metadata (`file_name`, `mime_type`, `byte_size`, `sha256_hash`, `storage_key`, `redaction_count`, `redaction_summary`), while raw artifact bytes are written to an isolated `EVIDENCE_STORAGE_DIR` outside any static file mount.
- **Server-Side SHA-256 & Verification Endpoint:** Upon upload, UTF-8 text/log artifacts undergo best-effort regex/Luhn PII & secret redaction (`app/services/redaction.py`) and are hashed with SHA-256. `GET`/`POST /api/attachments/{att_id}/verify` re-hashes the stored object and flags `VERIFIED`, `TAMPERED_OR_CORRUPTED`, or `MISSING_OBJECT`.
- **Honest Integrity Framing:** Server-side SHA-256 hashing provides **tamper-evident post-upload integrity** (detecting changes after server ingestion). It does **not** prove pre-upload authenticity on the client device, establish independent trusted timestamps outside the server UTC clock, or constitute court-admissible forensic chain-of-custody certification.

### 1.3 Append-Only Security Audit Logs (`app/services/audit.py`, `app/models/database.py`)
- Every authentication event, scope attestation approval/revocation, case creation/assignment/stage change, finding log, evidence upload/verification, and WebSocket rejection appends a hash-chained row to `audit_logs`.
- Both SQLAlchemy `before_flush` listeners and SQLite/PostgreSQL `BEFORE UPDATE OR DELETE` database triggers reject tampering attempts. `GET /api/audit-logs/verify` recomputes the full chain.

### 1.4 Serverless Database Connection Pooling (`app/core/config.py`)
For PostgreSQL deployments (e.g., Neon serverless Postgres), SQLAlchemy configures `pool_pre_ping=True`, `pool_recycle=300`, and `max_overflow=10` to recover cleanly from idle connection drops; local development and `pytest` runs support SQLite with foreign-key enforcement.

### 1.5 Resilient CISA KEV Ingestion (`app/services/threat_intel.py`)
- Fetches the US CISA Known Exploited Vulnerabilities JSON catalog with bounded exponential backoff, Pydantic schema validation, and idempotent DB upserts.
- If CISA upstream is unreachable, the backend serves its persisted stale DB cache (`X-Threat-Feed-Status: stale-cache`), and the frontend displays an explicit **Offline / Fallback Cache** badge when using stale/cached or offline fallback advisories.

---

## 2. Out of Scope / Future Work (Conceptual Roadmap — Not Implemented)

The following concepts from earlier ideation are **not implemented** in the current repository and are strictly **Out of Scope / Future Work**:
- **Cryptographic Escrow, Stripe Checkout, Smart Contracts & Marketplace Fees:** No real-money escrow, payment gateways, bounty pricing algorithms, or contractor payout flows exist in this codebase.
- **Automated Responder Credential Vetting & Commercial SOC Claims:** Account approval is a simple administrator boolean (`is_approved`) in the database—not an automated cyber range, background check, or certified/vetted specialist verification pipeline.
- **Ephemeral Docker Malware Sandboxing:** Attachment handling performs SHA-256 hashing, regex indicator extraction, and optional VirusTotal hash/IP lookups—not container-based binary detonation (`Cuckoo`, `tshark`, `YARA`, `Sigma`).
- **SecBERT Multi-Label NLP Triage:** Case classification uses deterministic rule/keyword matching (`app/services/triage.py`), not fine-tuned transformer inference.
- **Merkle-Tree Evidence Certificates & Trusted Timestamping Authorities:** Only sequential SHA-256 hash chaining (`audit_logs`) and per-artifact SHA-256 digests are implemented.

---

## 3. Repository References
- **Architecture & STRIDE Threat Model:** [ARCHITECTURE_FYP.md](file:///C:/Users/PMYLS/OneDrive/Desktop/Breachwyre/ARCHITECTURE_FYP.md)
- **Integration Tests:** `breachwyre-backend/tests/` (`py -m pytest -v`)
- **Benchmark Harness:** `breachwyre-backend/benchmarks/run_benchmarks.py`
- **Repository:** [github.com/govindamalhii/Breachwyre](https://github.com/govindamalhii/Breachwyre)
