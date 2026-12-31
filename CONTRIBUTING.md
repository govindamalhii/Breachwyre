# Contributing to Breachwyre

Thank you for your interest in **Breachwyre**, an open-source academic Final Year Project (FYP) platform for scoped security assessments, incident triage coordination, and cyber awareness training.

> **Academic / Demo Scope:** This repository is an academic software prototype. Contributions should focus on defensive engineering, test coverage, accessibility, and documentation accuracy. Real-money escrow, payment gateways, and automated offensive exploitation tooling are **Out of Scope / Future Work**.

---

## Code of Conduct
Be respectful, constructive, and transparent about assumptions, limitations, and security trade-offs.

---

## Good Areas to Contribute
* **Backend Hardening & Tests (`breachwyre-backend/`):** Expand `pytest` integration tests for RBAC/IDOR, scope allowlists, audit-log triggers, SHA-256 integrity checks, and CISA KEV resilience.
* **Benchmarking (`breachwyre-backend/benchmarks/`):** Add PostgreSQL vs. SQLite query and WebSocket load measurements.
* **Frontend UX & Accessibility (`breachwyre-frontend/`):** Improve keyboard navigation, mobile responsiveness, and offline/fallback status clarity.
* **Awareness Modules (`app/services/awareness.py`):** Add beginner-friendly phishing and security hygiene training scenarios.

---

## Out of Scope / Future Work (Not Currently Accepted as Core Scope)
- Stripe escrow vaults, payment webhooks, or cryptocurrency bounty transfers.
- Unsandboxed malware detonation or live target exploitation directly from the web server.
- Unverified "vetted/certified specialist" marketing claims.

---

## Local Development Setup

### Prerequisites
* Python 3.10+
* Node.js 18+ and npm
* Git

### 1. Backend (FastAPI + Pytest)
```powershell
cd breachwyre-backend
py -m pip install -r requirements.txt
py -m pytest -v
py main.py
```
*API runs at `http://127.0.0.1:3000` (Swagger docs at `/docs`).*

### 2. Frontend (React + Vite)
```powershell
cd breachwyre-frontend
npm install
npm run lint
npm run build
npm run dev
```
*Frontend runs at `http://localhost:5173`.*

---

## Maintainer
Maintained by **Govinda Malhi** ([@govindamalhii](https://github.com/govindamalhii)) — [github.com/govindamalhii/Breachwyre](https://github.com/govindamalhii/Breachwyre).
