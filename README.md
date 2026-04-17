# GigShield AI

**Tagline:** AI-powered parametric insurance that protects gig workers with real-time risk scoring, fraud intelligence, and instant claim workflows.

[Pitch Deck (Add Link)](https://example.com/gigshield-ai-pitch) | [Demo Video (Add Link)](https://example.com/gigshield-ai-demo)

## Problem Statement
Gig workers (delivery riders, driver-partners, freelancers) face frequent income shocks from accidents, weather disruptions, and operational uncertainty. Traditional insurance is slow, paperwork-heavy, and often unaffordable for workers with volatile income.

## Solution Overview
GigShield AI is a full-stack AI insurance platform built for gig workers. The platform predicts risk, detects fraudulent claims with a hybrid ML + rules engine, evaluates affordability before plan selection, and enables admin-supervised payout automation with coverage-cap logic.

## Key Features
- `AI Risk Engine`
  - Random Forest-based risk scoring (`0-100`) using location variance, working hours, claim frequency, and disruption signals.
- `Fraud Detection System`
  - Hybrid model: 7+ business rules + Isolation Forest anomaly scoring.
- `Claim Lifecycle Automation`
  - Claim submit -> fraud check -> admin decision -> payout (with strict coverage cap).
- `Affordability Engine`
  - Income vs premium classification: `Affordable`, `Risky`, `Not Recommended`.
- `User Dashboard`
  - Risk score, active plan, claim history, affordability insights, trend chart.
- `Admin Dashboard`
  - User management, claims review, fraud alerts, analytics charts.
- `Notification System`
  - In-app notifications for claim submitted, fraud detected, claim approved/rejected.
- `Business Model Layer`
  - Basic plan (`Rs99/month`) and Pro plan (`Rs299/month`) with clear benefit and coverage logic.

## Tech Stack
- Frontend: React (Vite), Tailwind CSS, Recharts
- Backend: Flask (Python), Blueprint-based modular APIs
- Database: MongoDB Atlas (or local MongoDB)
- ML: scikit-learn (Random Forest, Isolation Forest)
- Auth: JWT
- Infra: Docker + Docker Compose

## Architecture
GigShield AI follows a modular microservices-style backend design using Flask blueprints and domain services.

```text
[React + Tailwind Frontend]
          |
          | HTTP (JWT)
          v
[Flask API Gateway Layer]
  |-- /auth            -> login/register/token flows
  |-- /users           -> worker dashboard, plans, affordability
  |-- /risk-engine     -> AI risk scoring + trend snapshots
  |-- /fraud-detection -> rules + Isolation Forest signals
  |-- /claims          -> submit/review/payout-cap workflows
  |-- /admin           -> analytics, moderation, user management
  |-- /notifications   -> in-app event stream
          |
          v
[MongoDB Atlas]
  users | claims | risk_snapshots | notifications

[ML Layer]
  RandomForestRegressor -> risk score (0-100)
  IsolationForest       -> anomaly fraud signals
```

## Project Structure
```text
GigShield-AI/
├── client/                       # Frontend (logical: /frontend)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── user/
│   │   │   └── admin/
│   │   ├── components/
│   │   ├── context/
│   │   ├── api/
│   │   └── lib/
│   ├── Dockerfile
│   └── tailwind.config.js
├── backend/                      # Backend (logical: /backend)
│   ├── app/
│   │   ├── blueprints/           # routes
│   │   ├── services/             # business logic
│   │   ├── utils/                # shared helpers
│   │   └── ml/                   # model training/loading
│   ├── scripts/seed_demo.py      # sample data seeding
│   ├── requirements.txt
│   └── run.py
├── docs/
│   ├── GIGSHIELD_AI_SETUP.md
│   ├── GIGSHIELD_AI_DEMO_SCRIPT.md
│   ├── PITCH_DECK_CONTENT.md
│   └── PROJECT_STRUCTURE.md
├── docker-compose.gigshield.yml
├── requirements.txt              # convenience wrapper -> backend/requirements.txt
└── README.md
```

## Quick Setup (Local)
Detailed guide: [GIGSHIELD_AI_SETUP.md](docs/GIGSHIELD_AI_SETUP.md)

```bash
git clone <your-repo-url>
cd GigShield-AI
```

### Backend
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
python scripts/seed_demo.py
python run.py
```
Backend URL: `http://localhost:5000`

### Frontend
```bash
cd client
cp .env.example .env
npm install
npm run dev
```
Frontend URL: `http://localhost:5173`

## Docker Setup (Recommended for Judges)
```bash
docker compose -f docker-compose.gigshield.yml up --build -d
docker compose -f docker-compose.gigshield.yml run --rm seed
```
- App: `http://localhost`
- API health: `http://localhost:5002/api/v1/health`

## API Endpoints Summary
### Auth
- `POST /api/v1/auth/register`
- `POST /api/v1/auth/login`
- `GET /api/v1/auth/me`

### User
- `GET /api/v1/users/dashboard`
- `GET /api/v1/users/claims`
- `GET /api/v1/users/plans`
- `PUT /api/v1/users/plan`
- `GET /api/v1/users/weather-aqi`

### Claims + Fraud + Risk
- `POST /api/v1/claims`
- `GET /api/v1/claims`
- `PUT /api/v1/claims/<claim_id>/review`
- `POST /api/v1/fraud-detection/evaluate`
- `GET /api/v1/fraud-detection/alerts`
- `GET /api/v1/risk-engine/my-score`

### Admin + Notifications
- `GET /api/v1/admin/users`
- `GET /api/v1/admin/claims`
- `GET /api/v1/admin/analytics`
- `GET /api/v1/notifications`
- `PUT /api/v1/notifications/<notification_id>/read`

## Demo Credentials
- Admin: `admin@gigshield.ai` / `Admin@123`
- Worker: `aman@gigshield.ai` / `Worker@123`

## GitHub Polish Checklist
- `.env` pattern is used (`backend/.env.example`, `client/.env.example`)
- Backend dependencies documented in `backend/requirements.txt`
- Root `requirements.txt` added for convenience
- Seed script available at `backend/scripts/seed_demo.py`
- Routes and fraud service include clarity comments for maintainability

## Why This Will Win
- Fast to understand: judges see business impact and AI logic in under 2 minutes.
- Practical AI: models are tied directly to underwriting and fraud operations.
- End-to-end execution: worker UX, admin controls, ML inference, and payout logic are fully connected.
- Real deployment readiness: Dockerized stack, seed data, clear docs, and role-based dashboards.

## Differentiators vs Competitors
- Hybrid fraud engine (rules + anomaly ML), not just static threshold checks.
- Affordability-first insurance recommendation for low-income users.
- Transparent payout cap logic reduces ambiguity in claim outcomes.
- Built specifically for gig-worker operational risk, not generic retail insurance.

## Real-World Impact
GigShield AI can reduce claim turnaround time, improve trust in micro-insurance, and protect daily-income workers from sudden income disruption. It enables insurers and platforms to scale worker protection with lower ops overhead and stronger fraud control.

## License
MIT License. See [LICENSE.md](LICENSE.md).
