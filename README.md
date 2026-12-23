# HeartXAI 2.0

**Explainable AI Cardiovascular Assessment, TreeSHAP Attribution & Synthetic Decision-Support Platform**

[![CI Pipeline](https://img.shields.io/badge/CI-GitHub%20Actions-2088FF?logo=githubactions&logoColor=white)](./.github/workflows/ci.yml)
[![Python](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](./backend/requirements.txt)
[![React](https://img.shields.io/badge/Frontend-React%2018%20%2B%20TypeScript-61DAFB?logo=react&logoColor=black)](./frontend/package.json)
[![Database](https://img.shields.io/badge/Database-PostgreSQL%2016%20%2B%20Redis%207.2-336791?logo=postgresql&logoColor=white)](./infra/docker-compose.yml)
[![Classification Status](https://img.shields.io/badge/Classification-Investigational%20%2F%20Synthetic%20MVP-orange)](#4-governance-clinical--security-invariants)

> [!CAUTION]
> **Investigational Prototype — Not Clinically Validated & Not Cleared for Real Patient Use**
>
> HeartXAI 2.0 operates **exclusively on Category B synthetic personas and test fixtures** (`SYNTHETIC_DATA_ONLY=true`). Real patient health information (**Category C PHI**) is **strictly blocked at the API/schema boundary**. Model scores reflect statistical similarity to the historical retrospective UCI Cleveland dataset (`N=303`) and **never constitute a medical diagnosis, future 10-year cardiovascular risk prediction, confidence interval, or treatment instruction**.

---

## Table of Contents

1. [Project Identity & Current Phase](#1-project-identity--current-phase)
2. [Clone / Fork Context Anchor (Preserves Exact System Understanding)](#2-clone--fork-context-anchor)
3. [Architecture Overview](#3-architecture-overview)
4. [Governance, Clinical & Security Invariants (`ADR-001`–`012`, `DEC-001`–`005`)](#4-governance-clinical--security-invariants)
5. [ML Pipeline Provenance & Empirical Baseline (`Task A`)](#5-ml-pipeline-provenance--empirical-baseline)
6. [Technology Stack](#6-technology-stack)
7. [API Endpoints & Frontend Routes](#7-api-endpoints--frontend-routes)
8. [Repository Layout](#8-repository-layout)
9. [Quickstart: Running on Any Clone or Fork](#9-quickstart-running-on-any-clone-or-fork)
10. [Verification Gates & Commands](#10-verification-gates--commands)
11. [Development Timeline & Audit Trail](#11-development-timeline--audit-trail)
12. [Documentation Index](#12-documentation-index)

---

## 1. Project Identity & Current Phase

HeartXAI 2.0 is a full-stack explainable clinical decision-support prototype combining:
- **In-Process Calibrated ML (`Task A`):** Retrospective UCI Cleveland binary CAD classification (XGBoost + out-of-fold Platt scaling).
- **Exact TreeSHAP Explanations:** Deterministic C++ `TreeExplainer` log-odds feature attributions with accessible data-table fallback.
- **Constrained Counterfactual Explorer:** Actionability-bounded hypothetical `"what-if"` model score simulations (non-prescriptive).
- **Zero-Trust Auth & Consent Governance:** Argon2id password hashing, 15-minute memory-only access JWTs, 7-day `HttpOnly` refresh cookies with Redis fail-closed family rotation & reuse detection, RBAC, and strict 72-hour UTC patient-to-clinician consent grants.
- **Tamper-Evident Exports & Backups:** ReportLab 2-page PDF dossier with SHA-256 content seal and AES-256-GCM AEAD encrypted PostgreSQL backup/restore utilities.

**Current Verified Baseline:**
- Milestones `01–20` implemented, audited (`IMPLEMENTATION_INTEGRITY_AND_VALIDATION_AUDIT.md`), hardened (`CRITICAL_REMEDIATION_ROUND_01_REPORT.md`), live-verified against Docker Compose (`Postgres 16` + `Redis 7.2` + `Nginx` + `FastAPI` + `React`), **Phase 13** completed and audit-remediated ([`PHASE_13_FULL_COMPLETION_AUDIT_REPORT.md`](./PHASE_13_FULL_COMPLETION_AUDIT_REPORT.md)), **Phase 14** scaffolding verified across all 21 DTO contracts ([`PHASE_14_IMPLEMENTATION_REPORT.md`](./PHASE_14_IMPLEMENTATION_REPORT.md)), **Phase 15** UI & database/migration parity verified ([`PHASE_15_IMPLEMENTATION_REPORT.md`](./PHASE_15_IMPLEMENTATION_REPORT.md)), **Phase 16** auth/session/RBAC hardened ([`PHASE_16_IMPLEMENTATION_REPORT.md`](./PHASE_16_IMPLEMENTATION_REPORT.md)), **Phase 17 (`M08–M16` Intake, ML/SHAP/CF, Consent, Directory & PDF Export)** hardened ([`PHASE_17_IMPLEMENTATION_REPORT.md`](./PHASE_17_IMPLEMENTATION_REPORT.md)), and **Phase 18 (`M17–M20` Admin Console, Audit Trail, Security, Benchmark & Final QA)** completed ([`PHASE_18_IMPLEMENTATION_REPORT.md`](./PHASE_18_IMPLEMENTATION_REPORT.md)), with post-Phase-18 full live Docker/PostgreSQL/Redis/TLS/E2E verification recorded in [`LIVE_FULL_STACK_VERIFICATION_REPORT.md`](./LIVE_FULL_STACK_VERIFICATION_REPORT.md).

---

## 2. Clone / Fork Context Anchor

If you **copy, fork, or clone** this repository into a fresh workstation or open it in a new AI engineering session, read this section first so the system context stays identical:

### What Is Intentionally Enforced vs. Disabled in MVP
- **Enforced Server-Side:**
  - `SYNTHETIC_DATA_ONLY=true` mandatory across backend startup, synthetic seeder, and container builds (`Dockerfile.backend`).
  - User registration restricted to RFC 2606 non-routable synthetic domains (`@example.com`, `@example.org`, `@example.net`) + explicit synthetic attestation.
  - Authoritative 72-hour UTC clinician access guard (`authorize_assessment_access`) verifying patient ownership, clinician match, `ACTIVE` status, non-null `expires_at > now(UTC)`, and `revoked_at IS NULL`.
  - Fail-closed startup in `staging`/`production`: `backend/app/core/config.py` rejects `SECRET_KEY < 32` chars, rejects placeholder/dev substrings, and rejects `DEBUG=true`.
  - Fail-closed Redis session store (`backend/app/core/redis_client.py`): returns HTTP `503` if Redis is unreachable rather than bypassing revocation checks.
  - Numeric `fasting_blood_sugar_mgdl` persisted losslessly alongside derived ML binary flag `fbs` (`>= 120 mg/dL`).
- **Intentionally Disabled / Removed (Do NOT Re-Enable Without Governance Approval):**
  - **No `Task B` prospective 10-year ASCVD risk score:** `ascvd_10yr_risk` / `ascvd_risk_tier` remain `null` in MVP (`DEC-003`).
  - **No ±6.5% confidence intervals:** Removed unsupported uncertainty ranges from inference, API schemas, UI, and PDFs.
  - **No `30%` / `70%` risk tiering or automated crisis `tel:` alerts:** Gated pending clinical advisory review (`DEC-002`).
  - **No arbitrary clinician free-text notes:** `POST /api/v1/consents/doctor/assessments/{id}/notes` is disabled in the synthetic-only MVP to block accidental Category C PHI ingestion (`DEC-005`).

### Critical Operational Footguns to Know Before Running Anything
1. **Never point `TEST_DATABASE_URL` at a live staging or production database!**
   `backend/tests/conftest.py` runs `Base.metadata.drop_all()` around every test function, and `test_migrations_and_seeding.py` runs `DROP SCHEMA public CASCADE; CREATE SCHEMA public;` on PostgreSQL. Always run tests against an isolated test DB or default SQLite memory mode.
2. **`npm run dev` Proxies `/api` & `/health` Automatically:**
   `frontend/vite.config.ts` proxies `/api/*` and `/health/*` on `localhost:5173` directly to `http://localhost:8000`, so hybrid local development works cleanly without CORS friction.
3. **Runtime vs. Dev Dependencies:**
   `backend/requirements.txt` contains production runtime packages only (`Dockerfile.backend`); install `backend/requirements-dev.txt` for local dev, ML audits, `pytest`, `ruff`, `mypy`, and `bandit`.
4. **Known Dev-Only NPM Advisories (`FND-003`):**
   `npm audit --omit=dev` has **0 runtime vulnerabilities**. Full `npm audit` reports 6 dev-tooling advisories in `vitest`/`vite` (not bundled into Nginx static assets); tracked for a dedicated semver-major upgrade PR in Phase 14+.

---

## 3. Architecture Overview

```mermaid
flowchart LR
    U["Browser SPA<br/>React 18 + Vite + Tailwind"] -->|HTTPS :443<br/>HTTP :80 -> 301 TLS| N["Nginx 1.26 Edge Proxy<br/>TLS 1.2/1.3, HSTS, CSP, Rate Limit"]
    N -->|Static / SPA fallback| F["Frontend Runtime :8080<br/>nginx-unprivileged"]
    N -->|/api/v1/* & /health/*| B["FastAPI Monolith :8000<br/>RFC 7807, Correlation ID, RBAC"]
    B --> M["In-Process ML Engine<br/>XGBoost + Platt + TreeSHAP + CF"]
    B --> P["ReportLab PDF Export<br/>SHA-256 Sealed Dossier"]
    B -->|SQLAlchemy 2.0 + Alembic| DB[("PostgreSQL 16<br/>UUIDv7 + Append-Only Audit")]
    B -->|Fail-Closed TokenStore| R[("Redis 7.2<br/>Refresh Families + JTI Blacklist")]
```

---

## 4. Governance, Clinical & Security Invariants

### Confirmed Architectural Decisions (`ADR-001`–`ADR-012`)
| ID | Decision | Implemented Enforcement |
| :--- | :--- | :--- |
| `ADR-001` | Modular In-Process Monolith | FastAPI executes in-process XGBoost C-API inference (zero gRPC network hop) |
| `ADR-002` | PostgreSQL 16 Relational Store | ACID FKs, RFC 9562 `UUIDv7` keys, Alembic migrations `001`–`003` |
| `ADR-003` | Argon2id Password Hashing | `argon2-cffi` memory-hard verification (`backend/app/core/security.py`) |
| `ADR-004` | Dual-Token Session Lifecycle | 15-min in-memory access JWT + 7-day `HttpOnly` `SameSite=Lax` refresh cookie |
| `ADR-005` | Redis Fail-Closed Token Rotation | `RedisTokenStore` wipes entire family on reuse and raises HTTP `503` if Redis is down |
| `ADR-006` | Exact TreeSHAP Attribution | `TreeExplainer` log-odds attributions with additive efficiency verification |
| `ADR-007` | Docker Compose Orchestration | Root dev DB/cache (`docker-compose.yml`) & 5-service staging stack (`infra/docker-compose.yml`) |
| `ADR-008` | Strict Non-Diagnostic CDS Boundary | Experimental score wording, zero diagnosis/treatment claims |
| `ADR-009` | Bidirectional Unit Normalization | `mg/dL` $\leftrightarrow$ `mmol/L` conversion (`shared/data-dictionary.json`, UI + Pydantic schemas) |
| `ADR-010` | Nginx 1.26 Edge TLS Reverse Proxy | `:80 -> 301 https://`, TLS 1.2/1.3, HSTS, CSP, `X-Frame-Options: DENY`, rate zones |
| `ADR-011` | Country Configuration Adapter | JSON country profiles (`US`, `IN`, `GB`, `DEFAULT`) for localized units & synthetic directories |
| `ADR-012` | AES-256-GCM Offsite Backups | PBKDF2-HMAC-SHA256 + `AESGCM` authenticated streaming (`scripts/backup_aead.py`, `infra/scripts/*.sh`) |

### Authoritative Governance Decisions (`DEC-001`–`DEC-005` — Option A)
- **`DEC-001` (Hosting):** Tier A Minimal VPS profile (`~$25–$55/mo`); no public VPS deployment performed yet.
- **`DEC-002` (Clinical Governance):** Multi-track phased governance; sensitive clinical thresholds/emergency actions remain disabled pending physician review.
- **`DEC-003` (Prediction Scope):** Strictly **Task A** retrospective classification in MVP (`Task B` deferred to research).
- **`DEC-004` (Localization):** Universal country adapter schema demonstrated with `US`, `IN`, `GB`, `DEFAULT` synthetic directories.
- **`DEC-005` (Data Policy):** Category A (UCI research CSV), Category B (synthetic fixtures/personas — MVP runtime), **Category C (real PHI) strictly prohibited**.

---

## 5. ML Pipeline Provenance & Empirical Baseline

- **Dataset (`Category A`):** Unmodified UCI Cleveland Heart Disease dataset ([`ml/data/raw/cleveland_heart_disease_raw.csv`](./ml/data/raw/cleveland_heart_disease_raw.csv), `N=303`, stratified `80/20` split: `242` train / `61` holdout).
- **Anti-Leakage Pipeline:** Imputers fit strictly on training data (`ml/pipelines/prepare_data.py`), 5-fold out-of-fold Platt calibration (`ml/pipelines/train_model.py`), isolated holdout evaluation (`ml/pipelines/evaluate_model.py`).
- **Model Artifact (`v2.0.0`):**
  - **Artifact SHA-256:** `5f7ef04726fd985109a44927f8718697a94e096dd0734473da3246e3d4372086`
  - **Training OOF (`N=242`):** `AUROC = 0.8894`, `Brier = 0.1303`, `ECE = 0.0448`
  - **Holdout Test (`N=61`):** `AUROC = 0.9502`, `Brier = 0.0927`, `10-bin ECE = 0.1120` *(documented small-`N` quantization sensitivity in [`ml/registry/model_card.json`](./ml/registry/model_card.json); never claimed as clinical validity)*.

---

## 6. Technology Stack

| Layer | Technologies Used |
| :--- | :--- |
| **Frontend** | React 18 (`^18.3.1`), TypeScript (`^5.4.5`), Vite (`^5.4.11`), Tailwind CSS (`^3.4.15`), Radix UI, Zustand (`^5.1.0`), Zod (`^4.6.7`), React Router (`^7.18.7`), Lucide Icons |
| **Backend** | Python `3.11+`, FastAPI (`0.111.0`), Uvicorn (`0.30.1`), Pydantic v2 (`2.13.4`), SQLAlchemy (`2.0.30`), Alembic (`1.17.2`), `argon2-cffi`, `pyjwt`, `cryptography`, ReportLab |
| **Data & Cache** | PostgreSQL 16 (`postgres:16-alpine`), Redis 7.2 (`redis:7.2-alpine`), SQLite fallback for local unit tests |
| **ML & XAI** | Scikit-learn, XGBoost (`3.1.2`), SHAP (`TreeExplainer`), Pandas (`dev`/ML), NumPy, SciPy, PyArrow, Joblib |
| **Infra & QA** | Docker, Docker Compose, Nginx (`1.26-alpine`), Pytest, Vitest, `vitest-axe`, Ruff, ESLint (`jsx-a11y`), Mypy (`--strict`), Bandit, GitHub Actions |

---

## 7. API Endpoints & Frontend Routes

### Backend Routes (`backend/app/main.py` & `backend/app/api/v1/routes/`)
| Group | Endpoints | Purpose |
| :--- | :--- | :--- |
| **Root & Health** | `GET /`, `/health/live`, `/health/ready` *(plus `/api/v1/health/*`)* | Liveness, DB + ML artifact + Redis readiness probe |
| **Auth** | `POST /api/v1/auth/{register,login,refresh,logout}`, `GET /api/v1/auth/{me,patient-only-check}` | RFC 2606 registration, Argon2id login, cookie refresh rotation, RBAC check |
| **Assessments & XAI** | `POST /api/v1/assessments`, `GET /assessments`, `GET /{id}`, `GET /{id}/shap`, `POST /{id}/simulate`, `GET /{id}/export-pdf` | Task A scoring, TreeSHAP explanations, counterfactual scenarios, SHA-256 sealed PDF |
| **Consents & Clinician** | `POST/GET /api/v1/consents`, `POST /{grant_id}/revoke`, `GET /doctor/shared`, `GET /doctor/assessments/{id}`, `POST .../notes` *(disabled)* | 72-hour UTC consent grants, revocation, clinician read access |
| **Directory** | `GET /api/v1/directory/{countries,doctors,hospitals,insurance,resources}` | Country-filtered synthetic directory & educational resources |
| **Admin** | `GET /api/v1/admin/{audit-logs,users,models}`, `PATCH /api/v1/admin/users/{user_id}/status` | Append-only audit logs, user status control, model registry metadata |

### Frontend SPA Routes (`frontend/src/App.tsx`)
`/login` · `/register` · `/dashboard` · `/intake` · `/assessments/:id` · `/directory` · `/doctor` · `/admin` *(wildcard `*` redirects to `/dashboard` behind `ProtectedRoute`)*.

---

## 8. Repository Layout

See [`docs/REPOSITORY_STRUCTURE.md`](./docs/REPOSITORY_STRUCTURE.md) for the complete directory-by-directory map:
- `frontend/` — React SPA, Radix UI WCAG primitives, Tailwind theme, Vitest + `vitest-axe` tests, Vite build & dev proxy config
- `backend/` — FastAPI app, core security/errors/logging/Redis, SQLAlchemy models, Alembic migrations (`001`–`003`), services, ML serving, Pytest suite
- `ml/` — Category A raw Cleveland CSV, leak-free Parquet splits, training/evaluation scripts, serialized registry artifacts, ML tests
- `shared/` — Single-source-of-truth [`data-dictionary.json`](./shared/data-dictionary.json) & [`country-profiles.json`](./shared/country-profiles.json)
- `scripts/` — Synthetic cohort generator, idempotent DB seeder, latency benchmark, AES-256-GCM AEAD CLI
- `infra/` — Multi-stage Dockerfiles, 5-container `infra/docker-compose.yml`, hardened Nginx TLS config, bash backup/restore & K6 scripts
- `tests/` — Playwright E2E specification (`synthetic_patient_journey.spec.ts`)
- `docs/` — Phase 13 operational guides + archived Phase 1–12 governance & architecture dossiers

---

## 9. Quickstart: Running on Any Clone or Fork

Full setup instructions and troubleshooting live in [`docs/DEVELOPMENT_SETUP.md`](./docs/DEVELOPMENT_SETUP.md) and [`docs/ENVIRONMENT_CONFIGURATION.md`](./docs/ENVIRONMENT_CONFIGURATION.md).

### Clone & Prepare Environment
```bash
git clone https://github.com/sandeep-kumar-270904/Heart-Disease-Risk-Prediction.git heartxai-2.0
cd heartxai-2.0
cp .env.example .env
```

### Option A — Full 5-Container Staging Stack (`PostgreSQL 16 + Redis 7.2 + Backend + Frontend + Nginx TLS`)
```bash
# Supply strong external >=32 char SECRET_KEY and TLS certs under ./infra/nginx/certs/
export SECRET_KEY="$(openssl rand -hex 32)"
docker compose -f infra/docker-compose.yml up -d --build
docker compose -f infra/docker-compose.yml ps
```
Browse `https://localhost/` (HTTP `:80` redirects `301` → HTTPS `:443`).

### Option B — Hybrid Local Development (Docker DB/Redis + Native Hot-Reload Servers)
```bash
# 1. Start PostgreSQL 16 and Redis 7.2
docker compose up -d --wait

# 2. Backend venv, dependencies, migrations & synthetic seed
cd backend
python -m venv .venv
# Windows PowerShell: .\.venv\Scripts\Activate.ps1
# Linux/macOS:        source .venv/bin/activate
pip install --upgrade pip && pip install -r requirements-dev.txt
alembic upgrade head
python ../scripts/seed_synthetic_database.py --assessments 10 --seed 42
uvicorn app.main:app --reload --port 8000
```
In a second terminal:
```bash
cd frontend
npm ci
npm run dev   # http://localhost:5173 (proxies /api & /health -> :8000)
```

### Option C — Non-Docker Local Unit Tests & Offline ML Evaluation (`SQLite` Fallback)
```bash
# Runs backend + ML tests using in-memory SQLite + InMemoryTokenStore (no Docker required)
pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v

# Reproduce Task A ML metrics against ml/data/processed/test.parquet
python -m ml.pipelines.evaluate_model
```

### Synthetic Demo Accounts (Created by `seed_synthetic_database.py`)
| Role | Synthetic Email | Demo Password |
| :--- | :--- | :--- |
| **Patient** | `patient.demo@example.com` | `SyntheticPatient!2026` |
| **Clinician** | `clinician.demo@example.com` | `SyntheticDoctor!2026` |
| **Admin** | `admin.demo@example.com` | `SyntheticAdmin!2026` |

---

## 10. Verification Gates & Commands

Detailed procedures and SQLite-vs-Postgres test boundaries are documented in [`docs/TESTING_GUIDE.md`](./docs/TESTING_GUIDE.md) and [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md).

```bash
# Frontend checks (cd frontend)
npm run typecheck                           # tsc --noEmit
npm run lint                                # eslint --max-warnings 0 (ts + jsx-a11y)
npm run test:a11y                           # 7 dedicated route vitest-axe WCAG audits
npm test                                    # Full Vitest suite (6 files / 33 tests)
npm run build                               # Production Vite bundle verification
npm audit --omit=dev --package-lock-only    # Production runtime dependency audit (0 CVEs)

# Backend & ML checks (from repo root, with venv active)
ruff format --check backend/ ml/ scripts/
ruff check backend/ ml/ scripts/
cd backend && mypy --strict app/            # Strict typing across all 39 backend modules
cd .. && pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v
bandit -r backend/app -ll -ii               # Python SAST scan
python -m ml.pipelines.evaluate_model       # Holdout metric & SHA-256 verification
```

---

## 11. Development Timeline & Audit Trail

1. **Phase 1–12 (`docs/phase-12-final/`):** Research benchmarking, requirements, system architecture, governance decisions (`DEC-001`–`DEC-005`), and master 20-milestone roadmap.
2. **Milestones 01–20 (`e4b4d2d` → `576413f`):** Core implementation across React SPA, FastAPI, PostgreSQL/Alembic, Redis fail-closed auth, XGBoost + TreeSHAP + counterfactuals, PDF export, directory, consent portal, admin audit, and infra packaging.
3. **Integrity Audit & Critical Remediation Round 01 (`5423e71` → `67d5e7a`):** Fixed 72h UTC consent guard, removed false `±6.5%` confidence interval and unreviewed clinical strata/triage claims, enforced server-side synthetic-only MVP boundary, preserved numeric fasting blood sugar, hardened config & AES-256-GCM AEAD backups, and documented Task A ECE limits.
4. **Live Verification & Healthcheck Remediation (`18419e7` → `f7ecd2f`):** Verified live PostgreSQL 16 + Redis 7.2 behavior and fixed frontend Docker healthcheck (`127.0.0.1:8080`).
5. **Phase 13 Foundation, Completion Audit & Remediation (`79d791b` → `d83052a`):** Separated runtime/dev dependencies, aligned CI (`mypy --strict app/`, Redis service, runtime `npm audit`), added Vite `/api` dev proxy, fixed `test:a11y`, verified full 5-container live Docker stack health, and published clone/fork README baseline.
6. **Phase 14 Frontend & Backend Project Scaffolding Hardening (`27415c4` → `d5e1c0b`):** Expanded contract parity assertions across all 21 Pydantic $\leftrightarrow$ TypeScript DTOs plus unit constants, verified complete RFC 7807 exception envelopes, added `apiClient` header/error tests, and settled async route `a11y` mounts (`52/52` Python/ML tests, `25/25` frontend tests).
7. **Phase 15 Design System UI (M03) & Database/Migrations (M04) Hardening (`c81608d` → `ecf4f56`):** Removed residual `30%`/`70%` risk strata and hotline text from `Showcase.tsx`, added `Modal` Escape-key dismissal coverage, and verified full 14-table, column-name, and nullability parity between `alembic upgrade head` and `Base.metadata`.
8. **Phase 16 Auth, Sessions, Fail-Closed Redis & RBAC Hardening (`84f47b2` → `04df807`):** Enforced strict `type == "access"` checks, aligned `delete_cookie` security attributes, wired UI Sign Out to `POST /api/v1/auth/logout` for server revocation, cleared partial sessions on `/auth/me` login failure, synced profile `countryCode`, and expanded auth/session regression tests (`53/53` Python/ML tests, `27/27` frontend tests).
9. **Phase 17 Intake, ML/XAI, Directory, Consent & PDF Hardening (`M08–M16`):** Aligned TreeSHAP missing-value imputation with `InferenceService`, restored real biomarker units on `/shap`, added ReportLab XML escaping, unified PDF downloads on shared `apiFetchBlob` (`401` silent refresh), removed unreviewed `tel:` quick-dial CTA from `DirectoryPage`, linked consented reviews in `DoctorPortalPage`, and verified `53/53` Python/ML + `29/29` frontend tests.
10. **Phase 18 Admin Console, Security, Empirical Benchmarks & Final QA (`M17–M20`):** Prevented admin self-suspension (`409 Conflict`), added M17 Admin Model Registry & User Oversight UI with self-disable and `vitest-axe` tests, expanded cross-tenant consent isolation and admin RBAC tests, verified local empirical benchmarks (`0.504 ms` mean inference / `139.7 RPS` health probe) and Bandit SAST (`0 High`/`0 Medium`), and passed `53/53` Python/ML + `31/31` frontend tests.
11. **Post-Phase-18 Live Full-Stack & E2E Verification ([`LIVE_FULL_STACK_VERIFICATION_REPORT.md`](./LIVE_FULL_STACK_VERIFICATION_REPORT.md)):** Rebuilt 5-container `infra/docker-compose.yml` stack (`healthy`), passed all `53/53` backend/ML tests against live PostgreSQL 16, verified live Redis 7.2 token-family rotation/replay wipe/fail-closed behavior, passed 8-step Playwright Chromium E2E over Nginx HTTPS, verified AES-256-GCM encrypted backup & disposable DB restore (`3|10|3|3|0`), and measured `327.2 RPS` (`p95 = 46.56 ms`) concurrent HTTPS health throughput.

---

## 12. Documentation Index

### Phase 13 Developer Guides
- [`docs/DEVELOPMENT_SETUP.md`](./docs/DEVELOPMENT_SETUP.md) — Prerequisites, setup steps, migrations, Docker vs SQLite workflows, troubleshooting
- [`docs/ENVIRONMENT_CONFIGURATION.md`](./docs/ENVIRONMENT_CONFIGURATION.md) — Complete env variable reference, fail-closed checks, secret hygiene
- [`docs/REPOSITORY_STRUCTURE.md`](./docs/REPOSITORY_STRUCTURE.md) — Subsystem directory breakdown across the entire repo
- [`docs/TESTING_GUIDE.md`](./docs/TESTING_GUIDE.md) — Test suites, SAST, ML reproducibility, live DB vs SQLite scope
- [`docs/CONTRIBUTING.md`](./docs/CONTRIBUTING.md) — Governance rules, Conventional Commits, quality gates

### Root Audit & Verification Reports
- [`IMPLEMENTATION_INTEGRITY_AND_VALIDATION_AUDIT.md`](./IMPLEMENTATION_INTEGRITY_AND_VALIDATION_AUDIT.md)
- [`CRITICAL_REMEDIATION_ROUND_01_REPORT.md`](./CRITICAL_REMEDIATION_ROUND_01_REPORT.md)
- [`CONTROLLED_LIVE_INTEGRATION_VERIFICATION_REPORT.md`](./CONTROLLED_LIVE_INTEGRATION_VERIFICATION_REPORT.md)
- [`FRONTEND_HEALTHCHECK_REMEDIATION_REPORT.md`](./FRONTEND_HEALTHCHECK_REMEDIATION_REPORT.md)
- [`POST_FIX_LIVE_VERIFICATION_REPORT.md`](./POST_FIX_LIVE_VERIFICATION_REPORT.md)
- [`PHASE_13_IMPLEMENTATION_REPORT.md`](./PHASE_13_IMPLEMENTATION_REPORT.md)
- [`PHASE_13_FULL_COMPLETION_AUDIT_REPORT.md`](./PHASE_13_FULL_COMPLETION_AUDIT_REPORT.md)
- [`PHASE_14_IMPLEMENTATION_REPORT.md`](./PHASE_14_IMPLEMENTATION_REPORT.md)
- [`PHASE_15_IMPLEMENTATION_REPORT.md`](./PHASE_15_IMPLEMENTATION_REPORT.md)
- [`PHASE_16_IMPLEMENTATION_REPORT.md`](./PHASE_16_IMPLEMENTATION_REPORT.md)
- [`PHASE_17_IMPLEMENTATION_REPORT.md`](./PHASE_17_IMPLEMENTATION_REPORT.md)
- [`PHASE_18_IMPLEMENTATION_REPORT.md`](./PHASE_18_IMPLEMENTATION_REPORT.md)
- [`LIVE_FULL_STACK_VERIFICATION_REPORT.md`](./LIVE_FULL_STACK_VERIFICATION_REPORT.md)

### Historical Specifications
- [`docs/phase-12-final/`](./docs/phase-12-final/) — Governance register (`PROJECT_DECISION_REGISTER.md`), roadmap (`MASTER_IMPLEMENTATION_ROADMAP.md`), and Phase 1–12 dossiers.
