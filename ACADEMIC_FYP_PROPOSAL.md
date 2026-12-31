# UNIVERSITY FINAL YEAR PROJECT (FYP) FORMAL PROPOSAL

## PROJECT TITLE
### **Breachwyre: A Scoped Cybersecurity Triage, Tamper-Evident Evidence & Real-Time War Room Platform**

---

| **Field** | **Details** |
| :--- | :--- |
| **Candidate Name** | Govinda Malhi |
| **Degree Program** | Bachelor of Science in Computer Science / Cybersecurity |
| **Academic Department** | Department of Computer Science & Information Security |
| **Open Source Repository** | [https://github.com/govindamalhii/Breachwyre](https://github.com/govindamalhii/Breachwyre) |
| **Project Category** | Defensive Cybersecurity Engineering, Access Control, Auditability |

> **Academic / Demo Scope Notice:** Breachwyre is an academic Final Year Project prototype. Live penetration tests or incident triage engagements must only be performed against systems where the requester holds explicit written authorization and an administrator-approved **Scope Attestation**. Unimplemented research concepts (fine-tuned SecBERT inference, Docker malware sandboxing, blind SSH/terminal proxies, Merkle-tree certificates, and financial escrow) are explicitly designated as **Out of Scope / Future Work** in Section 6.

---

## 1. Executive Abstract

Small and mid-sized teams often lack structured workflows to coordinate scoped penetration testing requests, incident triage artifacts, and remediation tracking without falling back to ad-hoc emails or unauthenticated file shares.

This Final Year Project implements **Breachwyre**, a modular FastAPI + React/Vite + PostgreSQL/SQLite security coordination platform focused on verifiable access control and tamper-evident record keeping:
1. **Strict 4-Role RBAC & IDOR Guardrails:** Separates `requester`, `responder`, `auditor`, and `admin` privileges across REST and WebSocket endpoints with explicit ownership/assignment checks (`403` / `1008`).
2. **Scope Attestation Enforcement:** Requires requester ownership attestation, domain/IP/CIDR allowlists, expiration timestamps, and explicit operator (`admin`) approval before creating or advancing assessments.
3. **Append-Only Security Audit Logs & Hash Chaining:** Prevents `UPDATE`/`DELETE` on `audit_logs` via both ORM hooks and SQLite/PostgreSQL triggers while chaining records with SHA-256.
4. **Tamper-Evident Post-Upload Evidence Storage & Redaction:** Stores evidence bytes in an isolated object directory separate from SQL metadata, performs deterministic regex/Luhn redaction on UTF-8 text/log files, and exposes an on-demand SHA-256 verification endpoint (`/api/attachments/{id}/verify`).
5. **Resilient War Room WebSockets & CISA KEV Ingestion:** Provides JWT-authenticated WebSocket case chat with monotonic `seq` reconnect backfill plus a schema-validated CISA KEV worker with bounded retries, idempotent upserts, and stale-cache fallback.

---

## 2. Problem Statement & Motivation

Ad-hoc security triage and student/SME pentest coordination commonly suffer from three engineering gaps:
1. **Unauthorized Target Scope:** Without explicit allowlists and operator approval, requests targeting third-party or internal loopback/link-local addresses can slip into testing queues.
2. **Broken Authorization & Mutable Audit Trails:** Missing object-level authorization checks allow IDOR access across cases/files, while mutable log tables make post-incident accountability unverifiable.
3. **Fragile Evidence & External Dependencies:** Storing secrets/PII unredacted in logs, lacking post-upload integrity checks, or crashing threat-intel views during upstream CISA outages degrades operational reliability.

---

## 3. Implemented Architecture & Core Objectives

```mermaid
graph TB
    subgraph FrontendTier["Presentation Tier (breachwyre-frontend / React + Vite + Tailwind)"]
        UI["SPA Dashboards & Scope Attestation UI"]
        CHAT["WebSocket Client (seq Backfill + REST Fallback)"]
        KEVUI["Awareness Hub + CISA KEV Offline Fallback Badge"]
    end

    subgraph BackendTier["Application Tier (breachwyre-backend / Python FastAPI)"]
        FASTAPI["FastAPI Gateway + Structured Error Envelopes"]
        RBAC["JWT Auth + 4-Role RBAC & Rate Limiter"]
        SCOPE["Scope Attestation & Allowlist Guardrails"]
        TRIAGE["Rule-Based Classifier + Optional VirusTotal Lookup"]
        REDACT["Regex/Luhn Text Redactor + SHA-256 Object Store"]
        WS["Authenticated WS ConnectionManager (seq Sync)"]
        KEV["CISA KEV Retry/Upsert Worker"]
    end

    subgraph DataTier["Persistence & Object Storage"]
        DB[(PostgreSQL / SQLite + Immutable audit_logs Triggers)]
        OBJ["Isolated Evidence Object Directory (EVIDENCE_STORAGE_DIR)"]
    end

    UI <-->|HTTPS REST| FASTAPI
    CHAT <-->|WSS / WS + seq| WS
    FASTAPI --> RBAC
    RBAC --> SCOPE
    FASTAPI --> TRIAGE
    FASTAPI --> REDACT
    REDACT --> OBJ
    FASTAPI --> DB
    WS --> DB
    KEV --> DB
```

### 3.1 Implemented Subsystems
- **RBAC & Rate Limiting:** `app/core/security.py`, `app/core/rate_limit.py`, `app/core/errors.py`.
- **Target Ownership & Scope Guardrails:** `app/services/scope.py`, `app/routers/scopes.py`.
- **Append-Only Audit Chain:** `app/models/database.py` (ORM `before_flush` + SQLite/PostgreSQL triggers) and `app/services/audit.py`.
- **Evidence Integrity & Text Redaction:** `app/services/storage.py` and `app/services/redaction.py`. *(Honest scope: server-side SHA-256 proves post-upload integrity only—not pre-upload authenticity, client clock trust, or legal/court admissibility.)*
- **Rule-Based Triage & Optional VirusTotal Check:** `app/services/triage.py` (deterministic keyword scoring and specialist workload matching; optional VirusTotal v3 hash/IP lookup when `VT_API_KEY` is configured).
- **WebSocket Backfill & CISA KEV Resilience:** `app/routers/chat.py` and `app/services/threat_intel.py`.

---

## 4. Verification & Reproducible Benchmarks

Rather than synthetic projections, evaluation is backed by executable code in the repository:
1. **Integration Tests (`breachwyre-backend/tests/`):** `py -m pytest -v` verifies:
   - Role escalation rejection (`403` on self-registered `admin`/`auditor`), cross-user IDOR blocking (`403` / WS `1008`), read-only `auditor` enforcement, sliding-window `429` rate limiting, and non-leaking structured JSON error responses.
   - Scope attestation enforcement (loopback/link-local rejection, expiry, unapproved block, out-of-allowlist block, and post-revocation stage-start block).
   - `audit_logs` immutability against both ORM mutations (`AuditImmutabilityError`) and raw SQL `UPDATE`/`DELETE` triggers, plus SHA-256 chain validation.
   - Isolated evidence storage, regex/Luhn redaction of secrets/PII in text logs, and `/api/attachments/{id}/verify` detection of intact, tampered, and missing objects.
   - WebSocket `last_seq` reconnect backfill, frame/type validation, CISA KEV retry/backoff, malformed item filtering, idempotent upserts, and stale-cache fallback.
2. **Reproducible Benchmark Harness (`breachwyre-backend/benchmarks/run_benchmarks.py`):**
   - Measures real WebSocket fan-out delivery latency, 25-message reconnect backfill latency, and exact SQLAlchemy query counts across core endpoints under a 25-case dataset.

---

## 5. Honest Limitations
- **Post-Upload Integrity Only:** SHA-256 digests protect against post-upload modification or storage corruption; they do not authenticate client-side origin or replace an external RFC 3161 timestamping authority / legal chain of custody.
- **Regex/Luhn Redaction Scope:** Automated redaction inspects UTF-8 text/log files only and cannot sanitize secrets embedded inside binary screenshots, PDFs, or compressed archives.
- **Syntactic Scope Verification:** Scope allowlists validate domain/IP syntax and admin approval metadata rather than performing live DNS TXT verification or automated external port ownership checks.
- **Process-Local State:** In-memory rate limiting and WebSocket connection tracking assume a single backend worker; horizontal scaling requires Redis-backed state.

---

## 6. Out of Scope / Future Work
The following concepts are **not implemented** in this codebase and remain **Out of Scope / Future Work**:
- **Fine-Tuned SecBERT / Transformer AI Triage & MITRE ATT&CK Multi-Label Classifier** (current triage is deterministic rule/keyword-based).
- **Ephemeral Docker Malware Sandboxing & Automated Attack-Path Graphs** (`tshark`/YARA/Sigma detonation containers).
- **Zero-Trust Blind `xterm.js` Terminal Proxy & Executable SOAR Slash-Commands** (`/enrich`, `/contain`, `/postmortem`).
- **Hierarchical Merkle-Tree Notarization & Legal/Court-Admissible Forensic Certificates**.
- **Real-Money Escrow, Payment Gateways, Canary-Watch 80/20 Payouts, and Manual SOC Vetting Pipelines**.
