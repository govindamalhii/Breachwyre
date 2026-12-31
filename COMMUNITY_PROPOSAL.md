# Breachwyre — Open-Source Academic Project Overview

> **Academic / Demo Scope Notice:** Breachwyre is an open-source university Final Year Project (FYP) prototype for scoped security assessment coordination, incident triage workflows, and cyber awareness training. It is not a commercial managed SOC, legal entity, or financial marketplace. Live assessments require explicit written authorization and an operator-approved **Scope Attestation**.

* **GitHub Repository:** [https://github.com/govindamalhii/Breachwyre](https://github.com/govindamalhii/Breachwyre)
* **License:** Apache License 2.0
* **Author & Maintainer:** Govinda Malhi ([@govindamalhii](https://github.com/govindamalhii))

---

## Implemented Tech Stack

| Component | Technology | Implemented Role |
| :--- | :--- | :--- |
| **Backend API** | Python / FastAPI | REST endpoints, RBAC, scope guardrails, rate limiting, structured errors |
| **Real-Time War Room** | WebSockets + REST fallback | Authenticated case chat with monotonic `seq` backfill |
| **Database** | PostgreSQL / SQLite + SQLAlchemy 2.0 | Normalized schema + append-only `audit_logs` triggers |
| **Evidence Storage** | Isolated `EVIDENCE_STORAGE_DIR` | Separated object storage + server-side SHA-256 post-upload integrity + text/log redaction |
| **Frontend** | React 19, Vite, Tailwind CSS | Role-based workspaces, scope attestation modals, evidence verification UI |
| **Threat Telemetry** | US CISA KEV Worker | Bounded backoff, schema validation, idempotent upserts, and Offline / Fallback Cache support |

---

## Engineering Tracks (Implemented vs. Out of Scope / Future Work)

### Currently Implemented & Tested
- **Authorization & Scope Guardrails:** 4-role RBAC (`admin`, `responder`, `requester`, `auditor`), `403` IDOR enforcement, and mandatory target scope attestations.
- **Tamper-Evident Audit & Evidence Integrity:** Append-only `audit_logs` with hash chaining + DB triggers, server-side SHA-256 artifact re-verification, and regex/Luhn text/log redaction.
- **Testing & Benchmarks:** Pytest integration suite (`breachwyre-backend/tests/`) and WebSocket/DB query benchmark harness (`breachwyre-backend/benchmarks/run_benchmarks.py`).

### Out of Scope / Future Work
The following items are **not** implemented in this FYP repository and remain future research/engineering directions:
- Real-money escrow, Stripe checkout, invoicing, or bounty payout gateways.
- Automated malware detonation sandboxing (Docker / Cuckoo / YARA).
- Fine-tuned SecBERT / transformer ML threat classification.
- Merkle-tree distributed notarization or third-party background vetting pipelines.

---

## Quick Start

### 1. Run the Backend API & Tests
```powershell
cd breachwyre-backend
py -m pip install -r requirements.txt
py -m pytest -v
py main.py
```
*API runs at `http://127.0.0.1:3000` (Swagger UI at `/docs`).*

### 2. Run the Frontend Client
```powershell
cd breachwyre-frontend
npm install
npm run dev
```
*Frontend runs at `http://localhost:5173`.*
