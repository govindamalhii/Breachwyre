# Contributing to Breachwyre 🛡️

First off, thank you for considering contributing to **Breachwyre**! Open source is at the heart of our mission to democratize cybersecurity and provide immediate, decentralized incident response to organizations worldwide.

Whether you are fixing a typo, optimizing a database query, or implementing major features like our **Stripe Escrow Vault**, your contributions make a massive difference.

---

## 🧭 Table of Contents
1. [Our Code of Conduct](#our-code-of-conduct)
2. [How Can I Contribute?](#how-can-i-contribute)
3. [🔥 High-Priority Open Tasks (Get Involved!)](#-high-priority-open-tasks-get-involved)
4. [Local Development Setup](#local-development-setup)
5. [Git Workflow & Pull Requests](#git-workflow--pull-requests)
6. [Founder & Maintainer Credits](#founder--maintainer-credits)

---

## 📜 Our Code of Conduct
We are committed to providing a welcoming, inclusive, and harassment-free experience for everyone. Be respectful, constructive, and open to feedback. We follow standard open-source community standards.

---

## 💡 How Can I Contribute?

* **Reporting Bugs:** If you discover a bug, file a GitHub Issue with clear reproduction steps and screenshots.
* **Suggesting Enhancements:** Open an issue describing the feature, why it is needed, and any architectural considerations.
* **Code Contributions:** Check the list of open issues or high-priority tasks below, fork the repo, create a branch, and open a PR!

---

## 🔥 High-Priority Open Tasks (Get Involved!)

We have several exciting milestones open for community contributors:

### 1. 💳 Stripe Escrow Payments & Webhook Handler (Highest Priority)
* **Goal:** Allow victims to lock bounties into an Escrow hold using Stripe Checkout and release funds upon incident resolution.
* **Tech Stack:** Stripe Python SDK (`stripe`), FastAPI Webhook endpoint (`/api/payments/webhook`), React Stripe Elements.
* **Specification:**
  - Victim clicks "Fund Escrow" in `VictimDashboard.jsx`.
  - Backend creates a Stripe Checkout Session with `incident_id` in metadata.
  - On `checkout.session.completed`, the incident status updates to `Escrow Funded`.
  - On incident resolution by Admin/Victim, trigger transfer to the Expert.

### 2. 🧪 Automated Evidence Malware Sandboxing
* **Goal:** Automatically inspect uploaded files (PDFs, EXEs, PCAPs) in an isolated container or via VirusTotal / Cuckoo Sandbox API.
* **Tech Stack:** Python, Docker, Celery/BackgroundTasks.

### 3. 🧪 Comprehensive End-to-End & Unit Tests
* **Goal:** Add Pytest coverage for all FastAPI routes in `breachwyre-backend` and React Testing Library / Playwright tests for `shieldsource-frontend`.

---

## 🛠️ Local Development Setup

### Prerequisites
* Python 3.10+
* Node.js 18+ and npm
* Git

### 1. Clone Your Fork
```bash
git clone https://github.com/<YOUR-USERNAME>/Breachwyre.git
cd Breachwyre
```

### 2. Setup Backend (FastAPI)
```bash
cd breachwyre-backend
python -m venv venv

# Windows
venv\Scripts\activate
# Linux/macOS
source venv/bin/activate

pip install -r requirements.txt
python main.py
```
*API runs at `http://127.0.0.1:3000` (Swagger docs available at `http://127.0.0.1:3000/docs`).*

### 3. Setup Frontend (React + Vite)
```bash
cd ../shieldsource-frontend
npm install
npm run dev
```
*Frontend runs at `http://localhost:5173`.*

---

## 🔀 Git Workflow & Pull Requests

1. **Create a Branch:**
   ```bash
   git checkout -b feature/stripe-escrow-handler
   ```
2. **Follow Commit Conventions:**
   - `feat:` for new features (e.g., `feat: Add Stripe checkout session route`)
   - `fix:` for bug fixes (e.g., `fix: Null check for honeypot input in register`)
   - `docs:` for documentation updates
   - `test:` for test additions or refactors
3. **Push to Your Fork & Open a PR:**
   - Provide a clear summary of your changes.
   - Reference any relevant Issue numbers (e.g., `Closes #12`).
   - Include screenshots or test outputs.

---

## 👤 Founder & Maintainer
Breachwyre was founded and is led by **Govinda Malhi**. 
* Website: [https://breachwyre.com](https://breachwyre.com)
* GitHub: [@govindamalhii](https://github.com/govindamalhii)

All PRs will be reviewed by the core maintainers. Thank you for building the future of open-source cyber defense with us!
