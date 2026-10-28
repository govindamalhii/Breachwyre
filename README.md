# Breachwyre: The Decentralized Cyber Incident Response Network 🛡️

<div align="center">

[![License: Apache 2.0](https://img.shields.io/badge/License-Apache_2.0-blue.svg)](LICENSE)
[![PRs Welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](CONTRIBUTING.md)
[![Python 3.10+](https://img.shields.io/badge/Python-3.10+-3776AB.svg?logo=python&logoColor=white)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.100+-009688.svg?logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/React-18+-61DAFB.svg?logo=react&logoColor=black)](https://react.dev)
[![Production Website](https://img.shields.io/badge/Live-breachwyre.com-4F46E5.svg)](https://breachwyre.com)
[![API Status](https://img.shields.io/badge/API_Status-Online-emerald.svg)](https://breachwyre-api.onrender.com/api/health)

**"Hackers move in minutes. Traditional incident response takes days. We bridge the gap."**

[Explore Live Platform](https://breachwyre.com) • [Whitepaper / Thesis](THESIS.md) • [API Status](https://breachwyre-api.onrender.com/api/health) • [Contribute](CONTRIBUTING.md) • [Report a Bug](.github/ISSUE_TEMPLATE/bug_report.md)

</div>

---

## 🌍 The Vision

The traditional cybersecurity consulting industry is fundamentally broken. When an organization faces an active ransomware attack or critical zero-day breach, legacy response firms (such as Mandiant or CrowdStrike) typically demand six-figure retainers, extensive legal negotiation cycles, and 48-hour onboarding delays before anyone inspects the network.

**Breachwyre flips the script.** 
We are building the world's first open, decentralized Security Operations Center (SOC) where organizations can instantly broadcast active security incidents, spin up zero-trust WebSocket war rooms, lock bounties into an Escrow Vault, and directly deploy verified, elite cybersecurity researchers in real time.

---

## 🛡️ How the Escrow Marketplace Works

```mermaid
flowchart LR
    A["1. Breach Reported<br/>(Client / Victim)"] --> B["2. Bounty Vault Funded<br/>(Stripe Escrow)"]
    B --> C["3. Expert Assigned<br/>(Vetted Specialist)"]
    C --> D["4. Real-Time Mitigation<br/>(WSS War Room)"]
    D --> E["5. Payout Released<br/>(Verified Neutralization)"]
```

1. **The Breach:** A victim organization reports an active incident (Ransomware, Unauthorized Access, Cloud Misconfig, DDoS).
2. **The Vault:** The victim funds the incident bounty via our secure **Escrow Vault**. Funds are locked safely to guarantee both the client and expert are protected.
3. **The Deployment:** Breachwyre assigns a certified, vetted cybersecurity specialist (CISSP, CEH, OSCP vetted) based on attack category.
4. **The Mitigation:** Real-time bi-directional WebSocket triage room allows immediate telemetry, evidence sharing, and threat eradication.
5. **The Payout:** Upon verified threat remediation, the Escrow vault releases the bounty to the expert.

---

## 🚀 Key Platform Architecture

* **Zero-Trust Role-Based Access Control (RBAC):** Strict isolation between Victims, Certified Researchers, Interns, and Platform Administrators.
* **Real-Time War Rooms:** Native bi-directional WebSockets (`wss://`) handling live chat, evidence transmission, and read-receipt synchronization with zero latency.
* **Live Threat Intelligence:** High-speed cached feeds scraping US CISA Known Exploited Vulnerabilities (KEVs) for live dashboard threat tickers.
* **Serverless Resilience & Connection Pooling:** Engineered on Neon Serverless PostgreSQL with SQLAlchemy `pool_pre_ping=True` and connection recycling to withstand serverless sleep states.
* **Ephemeral Disk Defense:** In-memory Base64 asset encoding to ensure digital forensic evidence persists across server restarts.
* **Frictionless Bot Traps:** Invisible UI Honeypots to block automated registration bots with zero impact on human responders.

---

## 🌟 Roadmap & Active Bounties (Open for Contributions!)

We invite developers, ethical hackers, and open-source contributors from across the globe to help build the future of cyber defense. Check out our [CONTRIBUTING.md](CONTRIBUTING.md) guide!

| Priority | Feature / Module | Status | Good For |
| :---: | :--- | :---: | :--- |
| 🔥 **P1** | **Stripe Escrow Integration & Webhooks** | Open | Python, FastAPI, Stripe API |
| 🔥 **P2** | **Automated Malware Sandbox Detonation** | Open | Python, Docker, Cuckoo / VirusTotal |
| ⚡ **P3** | **Automated Pytest & Playwright E2E Suite** | Open | Testing, CI/CD, GitHub Actions |
| ⚡ **P4** | **Multi-Factor Authentication (WebAuthn / TOTP)** | Open | Security, Cryptography |
| 💡 **P5** | **AI Threat Triage Fine-Tuning** | In Progress | Scikit-Learn, NLP, FastText |

---

## 🛠️ Quick Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/govindamalhii/Breachwyre.git
cd Breachwyre
```

### 2. Run the Backend API
```bash
cd breachwyre-backend
python -m venv venv
# Activate: source venv/bin/activate (Linux/Mac) or venv\Scripts\activate (Windows)
pip install -r requirements.txt
python main.py
```
*API runs at `http://127.0.0.1:3000` (Swagger UI at `/docs`)*

### 3. Run the Frontend Client
```bash
cd ../breachwyre-frontend
npm install
npm run dev
```
*Frontend runs at `http://localhost:5173`*

---

## 🤝 How to Contribute

We welcome pull requests from everyone! 
Please read our [**Contributing Guidelines (CONTRIBUTING.md)**](CONTRIBUTING.md) to understand branch naming, code styles, and PR submission processes.

1. Fork the Project
2. Create your Feature Branch (`git checkout -b feature/StripeEscrow`)
3. Commit your Changes (`git commit -m "feat: Implement Stripe checkout session"`)
4. Push to the Branch (`git push origin feature/StripeEscrow`)
5. Open a Pull Request

---

## ⚖️ License & Trademarks

Breachwyre is released under the **[Apache License 2.0](LICENSE)**.

*You are free to use, modify, distribute, and contribute to the code. The Breachwyre name, logos, and trademarks are protected and reserved by the founder and project maintainers.*

---

## 👤 Founder & Core Maintainer

**Govinda Malhi**  
* Founder & Lead Architect of Breachwyre
* Platform: [breachwyre.com](https://breachwyre.com)
* GitHub: [@govindamalhii](https://github.com/govindamalhii)

*Questions or strategic partnerships? Open a discussion on GitHub or reach out via [breachwyre.com/contact](https://breachwyre.com).*
