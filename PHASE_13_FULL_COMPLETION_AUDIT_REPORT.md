# HeartXAI 2.0 — Phase 13 Full Implementation Integrity, Repository Foundation & Completion Audit Report

**Project:** HeartXAI 2.0  
**Audit:** Phase 13 Completion Audit (Independent Verification)  
**Branch:** `main`  
**Audited Commit (`HEAD` / `origin/main`):** `79d791b972c12593f1c622b957ac19d3bd3e80fe`  
**Audit Date:** 26 November 2026  
**Final Phase Gate Decision:** **`OPTION B — PHASE 13 CONDITIONALLY APPROVED`**

---

## 1. Executive Summary

An independent, read-only audit of the completed **Phase 13 (Repository Foundation & Development Environment Implementation)** deliverables was executed against commit `79d791b` (`chore(phase-13): complete repository foundation, CI alignment and developer docs`) without modifying application code, configs, manifests, schemas, ML artifacts, or infrastructure.

**Bottom Line:**
- **Zero CRITICAL or HIGH findings** were identified. Git integrity is spotless (`433` tracked files, zero tracked `.env`/secrets/keys/dumps/backups), fail-closed production settings (`backend/app/core/config.py`) and sensitive-text log scrubbing (`backend/app/core/logging.py`) hold cleanly, Python static/type/security/test gates pass (`ruff` 66 files, `mypy --strict` 39/39 backend files, `bandit` 0 High/Medium, `pytest` 51/51 local scope), frontend static/accessibility/unit/build checks pass (`tsc --noEmit`, `eslint`, `vitest` 24/24, Vite build), `npm audit --omit=dev` reports **0 runtime vulnerabilities**, and the 5-container `infra/docker-compose.yml` live stack now runs with all 4 healthcheck-enabled containers **`healthy`** and Nginx TLS serving `200 OK`.
- However, independent execution uncovered **4 MEDIUM** and **3 LOW** defects (plus **1 INFORMATIONAL** item) that prevent unconditional sign-off (`OPTION A`): most notably, `docs/DEVELOPMENT_SETUP.md` states Vite proxies `/api/v1/*` while `frontend/vite.config.ts` defines no `server.proxy` and `VITE_API_BASE_URL` is omitted from `.env.example`/`docs/ENVIRONMENT_CONFIGURATION.md`; `backend/requirements.txt` still bundles `pytest*` packages inside the runtime container manifest; `npm audit` reports 6 dev-only advisories (`vitest`/`vite`); `.github/workflows/ci.yml` omits a live Redis service container, `app/models` mypy check, dependency vulnerability scanning, and an executable Playwright harness; and `npm run test:a11y` skips 23/24 tests due to a test-name pattern mismatch.
- Accordingly, Phase 13 is **`OPTION B — PHASE 13 CONDITIONALLY APPROVED`**: Phase 14 prerequisites are intact and Phase 14 may safely proceed alongside tracked remediation of the MEDIUM/LOW items listed in Section 19.

---

## 2. Audit Scope

This audit evaluated all Phase 13 foundation dimensions strictly read-only:
- Git history, remote synchronization, `.gitignore` coverage, and secret hygiene (`Audit B`, `Audit J`).
- Original Phase 13 requirement traceability across repository setup, environment configuration, manifests, scripts, quality config, CI/CD, and docs (`Audit A`).
- End-to-end developer environment reproducibility, Python/Node dependency separation, and CVE posture (`Audit C`, `Audit E`).
- Environment variable and secret handling across `Settings`, Compose, frontend API client, and AES-256-GCM AEAD backup scripts (`Audit D`).
- Actual execution of frontend, backend, ML, static security, and Compose configuration/runtime checks (`Audit F`, `Audit G`, `Audit H`, `Audit I`, `Audit K`).
- Readiness assessment for Phase 14 (**Frontend and Backend Project Scaffolding**) (`Section 18`).

---

## 3. Repository Baseline

| Attribute | Verified State |
| :--- | :--- |
| **Repository Path** | `c:\Users\edhub\Desktop\Anti Gravity Projects\heartxai-2.0` |
| **Remote (`origin`)** | `https://github.com/sandeep-kumar-270904/Heart-Disease-Risk-Prediction.git` (fetch & push) |
| **Branch & Sync** | `main`, synchronized cleanly with `origin/main` (`79d791b972c12593f1c622b957ac19d3bd3e80fe`) |
| **Tracked Files** | `433` files (`git ls-files`) |
| **Toolchain Observed** | Python `3.11.9`, Node `v26.13.1`, npm `11.20.0`, Git `2.56.1.windows.1`, Ruff `0.15.17`, Mypy `2.4.1`, Pytest `9.0.3`, Bandit `1.9.4`, Docker `29.9.3` (Desktop `4.99.0`), Docker Compose `v5.7.0` |
| **Live Container Runtime** | Running (`infra` Compose project with scratch port override `compose-ports.override.yml`: `heartxai-staging-db`, `heartxai-staging-cache`, `heartxai-backend`, `heartxai-frontend` all `healthy`; `heartxai-proxy` `running` on `:80`/`:443`) |

---

## 4. Requirement Traceability Matrix (Audit A)

| # | Requirement | Expected Implementation | Actual Evidence | Status | Finding |
| :--- | :--- | :--- | :--- | :--- | :--- |
| 1 | Repository baseline inspection | Baseline state, gaps, and tooling documented accurately | Inspected commit `79d791b`, `433` tracked files, prior Phase 12 & remediation reports | **PASSED** | None |
| 2 | Repository organization | Clear modular separation across frontend, backend, ML, infra, scripts, shared, tests, docs | Clean layout verified; documented in `docs/REPOSITORY_STRUCTURE.md` (minor Alembic filename typo) | **PARTIALLY PASSED** | `FND-006` |
| 3 | Development environment setup | Reproducible clone-to-run guide for Docker & SQLite paths | `docs/DEVELOPMENT_SETUP.md` accurate for Compose & SQLite, except Vite `/api/v1/*` proxy claim conflicts with `frontend/vite.config.ts` and `backend/.venv` not created on host | **PARTIALLY PASSED** | `FND-001`, `FND-002` |
| 4 | Environment configuration | Complete `.env.example`, fail-closed non-local checks, var docs | `config.py` fails closed in staging/prod; `VITE_API_BASE_URL` missing from `.env.example` & docs; unused `BACKEND_PORT`/`FRONTEND_PORT` in `.env.example` | **PARTIALLY PASSED** | `FND-001`, `FND-006` |
| 5 | Secret hygiene | Zero committed secrets/envs/keys/dumps, log scrubbing | `git ls-files` regex match = `0`; `.gitignore` covers `.env*`, `*.pem`, `*.key`, `*.gcm`, `backups/`; `logging.py` redacts credentials/email | **PASSED** | None |
| 6 | Dependency & version management | Synchronized lockfiles, separated runtime vs dev deps, vulnerability accounting | `npm ci --dry-run` in sync & `0` runtime CVEs; however `pytest*` remains in runtime `backend/requirements.txt`, no Python hash lockfile, 6 dev-only `npm audit` CVEs | **PARTIALLY PASSED** | `FND-002`, `FND-003` |
| 7 | Development scripts | All frontend, backend, DB, and validation scripts exist & work | `typecheck`, `lint`, `test`, `build`, `ruff`, `mypy`, `pytest`, `bandit`, `evaluate_model` pass; `npm run test:a11y` skips 23/24 tests (`FND-005`); `tests/e2e` lacks Playwright config/dep (`FND-004`) | **PARTIALLY PASSED** | `FND-004`, `FND-005` |
| 8 | Code quality configuration | `.editorconfig`, Ruff, ESLint, Mypy, Pytest, pre-commit covering source dirs | `.editorconfig`, `.pre-commit-config.yaml`, `pyproject.toml`, `.eslintrc.cjs`, `tsconfig.json` strict & passing; `ci.yml` omits `app/models` in mypy call | **PASSED** *(Minor gap noted)* | `FND-004` |
| 9 | CI/CD foundation | Valid triggers, read permissions, lockfile use, checks fail build on error | `.github/workflows/ci.yml` YAML valid (`YAML_OK`), least-privilege `contents: read`, runs Ruff/Mypy/Vitest/Bandit/Postgres Pytest/Compose; lacks Redis service & Playwright/dep audit (remote GHA unexecuted) | **PARTIALLY PASSED** | `FND-004` |
| 10 | Documentation foundation | Accurate `README.md` + 5 docs aligned with actual code & non-diagnostic governance | All 6 docs created/updated cleanly; `DEC-002`/`003`/`005` preserved; minor inaccuracies in Vite proxy claim (`FND-001`), Alembic filename (`FND-006`), and pre-Docker startup report state | **PARTIALLY PASSED** | `FND-001`, `FND-006` |
| 11 | Automated verification | Feasible test, lint, build, security & Compose checks executed | All local suites executed & passed in this audit; `npm audit --omit=dev` = 0; live container stack verified healthy; Playwright E2E / GHA cloud / shell script runtime not executed | **PARTIALLY PASSED** | `FND-003`, `FND-004`, `FND-008` |
| 12 | Git & change-control discipline | Clean tree, Conventional Commits, synced remote, no forced rewrites | `git fsck` clean, `main == origin/main` at `79d791b`, Conventional Commits preserved | **PASSED** | None |
| 13 | Required deliverables | Phase 13 guides, configs, manifests, `PHASE_13_IMPLEMENTATION_REPORT.md` | All 12 Phase 13 files present in `79d791b` | **PASSED** | None |
| 14 | Phase 13 acceptance criteria | Safe, reproducible, verified foundation ready for Phase 14 | Satisfied conditionally under `OPTION B` with 4 MEDIUM + 3 LOW follow-up items | **PARTIALLY PASSED** | `FND-001`–`FND-006` |

---

## 5. Git Integrity Findings (Audit B)

- **Identity & Sync:** `main` points to `79d791b972c12593f1c622b957ac19d3bd3e80fe`, matching `origin/main` (`https://github.com/sandeep-kumar-270904/Heart-Disease-Risk-Prediction.git`).
- **History & Cleanliness:** `git fsck --no-progress` exited `0`; prior to creating this report, `git status -s` returned clean (`0` modified, `0` deleted, `0` untracked). Recent 10 commits follow Conventional Commits (`chore`, `docs`, `fix`, `feat`).
- **Sensitive Artifact Scan (`git ls-files`):** `0` tracked matches for `.env`, `.env.*` (outside `!.env.example`), `*secret*`, `*key*`, `*.pem`, `*.crt`, `*.pfx`, `*.gcm`, `*.sqlite`, `*.db`, `dump.sql`, or `backups/`.
- **`.gitignore` Coverage:** Covers Python caches/venvs, `.pytest_cache/`, `.mypy_cache/`, `.ruff_cache/`, `node_modules/`, `dist/`, `.env`, `.env.*` (`!.env.example`), certs/keys (`*.pem`, `*.key`, `*.cert`, `*.crt`, `*.pfx`), SQLite, `*.sql.gz`, `*.sql.gz.gcm`, `*.gcm`, `backups/`, `data/postgres/`, `data/redis/`, and OS/IDE noise.
- **Residual Structural Note:** Local `.env` and `backend/.venv` do not exist on the audited machine (host uses global Python `3.11.9`). The live `infra` Compose stack relies on an out-of-repo scratch override file (`compose-ports.override.yml`) to remap Postgres/Redis host ports `15432`/`16379` around unrelated running container `ai_reviewer_db` (`5432`).

---

## 6. Environment Reproducibility Findings (Audit C)

1. **Verified Commands:** `cd frontend && npm ci --dry-run` (`up to date in 2s`), `npm run typecheck`, `npm run lint`, `npm test` (`24/24` passed), `npm run build`, `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` (`51/51` passed), `pytest backend/tests/test_api_health.py ml/tests/test_data_preparation.py -q` (from repo root, `9/9` passed), `python -m ml.pipelines.evaluate_model` (`EVAL_EXIT=0`, `auroc: 0.9502`, `feature_order_matches_contract: true`), `alembic` up/down/up tested in SQLite within `test_migrations_and_seeding.py`, and live multi-container Compose routing (`http://127.0.0.1/` -> `301`, `https://127.0.0.1/` & `/dashboard` & `/health/live` & `/health/ready` -> `200`).
2. **Reproducibility Gap (`FND-001` — MEDIUM):** Running native non-Docker frontend (`npm run dev` on `:5173`) + backend (`uvicorn` on `:8000`) directly from `docs/DEVELOPMENT_SETUP.md` does **not** proxy `/api/v1/*` because `frontend/vite.config.ts` has no `server.proxy` block and `.env.example` does not set `VITE_API_BASE_URL=http://localhost:8000/api/v1`.
3. **Host Venv & Root Postgres Port (`FND-002`, `FND-007`):** Because `backend/.venv` was not created locally and global Python holds unrelated packages (`google-adk`, `chromadb`, `mcp`, `streamlit`), `pip check` fails globally even though HeartXAI imports succeed cleanly; additionally, default `POSTGRES_PORT=5432` conflicts on hosts already running another database on `5432`.

---

## 7. Environment Variables and Secret Management Findings (Audit D)

| Variable | Defined in `.env.example` | Used in Code / Infra | Required | Validated | Finding |
| :--- | :---: | :--- | :---: | :---: | :--- |
| `ENVIRONMENT` | Yes (`development`) | `config.py`, `auth.py`, `health.py`, `logging.py`, `infra/docker-compose.yml` | No (default) | Normalized check triggers fail-closed prod/staging rules | Clean |
| `DEBUG` | Yes (`true`) | `config.py`, `logging.py`, `infra/docker-compose.yml` (`"false"`) | No (default) | Startup fails closed if `True` in staging/prod | Clean |
| `SYNTHETIC_DATA_ONLY` | Yes (`true`) | `config.py`, `auth_service.py`, `assessment_service.py`, `health.py`, `main.py`, `seed_synthetic_database.py`, `Dockerfile.backend` | Yes (policy) | Enforced `True` at runtime/seeder | Clean |
| `PROJECT_NAME` | Yes (`"HeartXAI 2.0"`) | `config.py`, `main.py`, `health.py` | No | Pydantic string | Clean |
| `VERSION` | Yes (`"2.0.0"`) | `config.py`, `main.py`, `health.py` | No | Pydantic string | Clean |
| `API_V1_STR` | Yes (`"/api/v1"`) | `config.py`, `main.py` | No | Pydantic string | Clean |
| `SECRET_KEY` | Yes (dev-only marker) | `config.py`, `security.py`, `infra/docker-compose.yml` (`:?`) | **Yes (staging/prod)** | Length `>=32` & rejects 7 insecure markers in staging/prod; Compose `:?` fail-closed | Clean |
| `ALGORITHM` | Yes (`HS256`) | `config.py`, `security.py` | No | Pydantic string | Clean |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | Yes (`15`) | `config.py`, `security.py`, `auth.py`, `auth_service.py` | No | Aligned at `15` | Clean |
| `REFRESH_TOKEN_EXPIRE_DAYS` | Yes (`7`) | `config.py`, `security.py`, `auth.py`, `auth_service.py` | No | Aligned at `7` | Clean |
| `DATABASE_URL` | Yes | `config.py`, `database.py`, `alembic/env.py`, `infra/docker-compose.yml` | Yes (Postgres staging/prod) | SQLite fallback for local/tests | Clean |
| `TEST_DATABASE_URL` | Documented in guide (not `.env.example`) | `backend/tests/conftest.py`, `test_migrations_and_seeding.py`, `ci.yml` | No | Switches tests cleanly from SQLite to Postgres | Info |
| `REDIS_URL` | Yes | `config.py`, `redis_client.py`, `health.py`, `infra/docker-compose.yml` | Yes (live auth) | `RedisTokenStore` fails closed (HTTP `503`) if unreachable | Clean |
| `CORS_ORIGINS` | Yes | `config.py`, `main.py` | No | Pydantic `list[str]` | Clean |
| `MODEL_DIR` | Yes | `config.py` (ML serving path) | No | Pydantic string | Clean |
| `ACTIVE_MODEL_VERSION` | Yes | `config.py` | No | Pydantic string | Clean |
| `POSTGRES_USER` | Yes | `docker-compose.yml`, `infra/docker-compose.yml`, `infra/scripts/*.sh` | Compose/Backup | Defaults provided | Clean |
| `POSTGRES_PASSWORD` | Yes (`heartxai_password`) | `docker-compose.yml`, `infra/docker-compose.yml` | Compose | Dev default only | Clean |
| `POSTGRES_DB` | Yes (`heartxai_db`) | `docker-compose.yml`, `infra/docker-compose.yml`, `infra/scripts/*.sh` | Compose/Backup | Defaults provided | Clean |
| `POSTGRES_PORT` | Yes (`5432`) | `docker-compose.yml` (`${POSTGRES_PORT:-5432}`) | No | Host port mapping | Clean |
| `REDIS_PORT` | Yes (`6379`) | `docker-compose.yml` (`${REDIS_PORT:-6379}`) | No | Host port mapping | Clean |
| `TLS_CERT_DIR` | Commented optional | `infra/docker-compose.yml` (`:-./nginx/certs`) | Infra Compose | Host mount verified | Clean |
| `BACKUP_ENCRYPTION_KEY` | Commented optional | `scripts/backup_aead.py`, `infra/scripts/*.sh` (`:?`) | Backup/Restore | `>=16` chars enforced (`ValueError`) | Clean |
| **`VITE_API_BASE_URL`** | **Missing** | `frontend/src/services/apiClient.ts:5` | Non-proxy dev | Undocumented in `.env.example` & docs; defaults to `'/api/v1'` | **`FND-001` (MEDIUM)** |
| **`BACKEND_PORT`** | Defined (`8000`) | **Unused** | No | Never interpolated in Compose/backend/docs | **`FND-006` (LOW)** |
| **`FRONTEND_PORT`** | Defined (`5173`) | **Unused** | No | Never interpolated in Compose/Vite/docs | **`FND-006` (LOW)** |

---

## 8. Dependency and Version Integrity (Audit E)

- **Frontend (`frontend/package.json` & `package-lock.json`):**
  - Lockfile synchronized: `npm ci --dry-run` reports `up to date in 2s`.
  - Runtime dependencies (`npm audit --omit=dev`): **0 vulnerabilities**.
  - Full audit (`npm audit` including `devDependencies`): **6 vulnerabilities (`3 moderate`, `1 high`, `2 critical`)** — all confined to development build/test tooling (`FND-003`):
    - `vitest` (`<=4.1.10`, direct `devDependency`, **critical**; fix requires breaking upgrade to `vitest@5.1.2`)
    - `tinypool` (`<=2.1.1`, transitive under `vitest`, **critical**, GHSA-5gmw-xhrv-c9v3 / GHSA-85c8-ppgw-ccpr; fix `vitest@5.1.2`)
    - `vite` (`<=6.4.3`, direct `devDependency`, **high**; fix requires breaking upgrade to `vite@8.3.8`)
    - `esbuild` (`<=0.24.2`, transitive under `vite`, **moderate**, GHSA-67mh-4wv8-2f99; fix `vite@8.3.8`)
    - `@vitest/mocker` (`<=4.1.11`, transitive under `vitest`, **moderate**, GHSA-82fw-gwwq-j7x9 / GHSA-qxg6-89mg-rqv8; fix `vitest@5.1.2`)
    - `vite-node` (`<=2.2.0-beta.2`, transitive under `vitest`, **moderate**; fix `vitest@5.1.2`)
  - Missing test runner dependency for E2E spec: `tests/e2e/synthetic_patient_journey.spec.ts` imports `@playwright/test`, which is not declared in `frontend/package.json` or any root manifest (`FND-004`).
- **Backend (`backend/requirements.txt` & `backend/requirements-dev.txt`):**
  - Positive: `joblib>=1.3.2` was added explicitly to `requirements.txt`, and `pandas`, `pypdf`, `ruff`, `mypy`, and `bandit[toml]` were isolated into `requirements-dev.txt`.
  - Defect (`FND-002`): `pytest==9.0.3`, `pytest-asyncio>=0.23.0`, and `pytest-cov>=5.0.0` remain in runtime `backend/requirements.txt` (`infra/docker/Dockerfile.backend` installs them into production runtime containers). Several runtime specs use `>=` without a pinned constraints/hash lockfile.
  - Host `pip check`: Reported conflicts with unrelated pre-installed global Python packages (`chromadb`, `google-adk`, `google-cloud-aiplatform`, `mcp`, `opentelemetry-*`, `sklearn-compat`, `streamlit`) because global Python `3.11.9` is used instead of an isolated `backend/.venv`.
- **Container Base Images:** Consistent across files (`postgres:16-alpine`, `redis:7.2-alpine`, `python:3.11-slim`, `node:20-alpine`, `nginx:1.26-alpine` / `nginxinc/nginx-unprivileged:1.26-alpine`).

---

## 9. Development Scripts and Tooling Findings (Audit F)

- **Working Scripts Executed Cleanly:** `npm run typecheck`, `npm run lint`, `npm test`, `npm run build`, `ruff format --check backend/ ml/ scripts/`, `ruff check backend/ ml/ scripts/`, `mypy --strict ...`, `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v`, `bandit -r backend/app -ll -ii`, `python -m ml.pipelines.evaluate_model`.
- **Broken / Mismatched Script (`FND-005` — LOW):** `frontend/package.json` defines `"test:a11y": "vitest run --testNamePattern=accessibility"`. Running it executed only **1 of 24** tests (`1 passed | 23 skipped`) and **skipped all 7 route audits in `frontend/src/tests/a11y.test.tsx`** because those `it(...)` blocks contain `"axe-core WCAG audit"`, not `"accessibility"`.
- **Backup Shell Scripts (`infra/scripts/backup_encrypted.sh`, `restore_encrypted.sh`):** Inspected read-only; both correctly enable `set -euo pipefail`, require `BACKUP_ENCRYPTION_KEY`, avoid plaintext temp files, and verify SHA-256 checksums. Syntax execution via `bash -n` failed inside the Windows sandbox environment (`E_ACCESSDENIED` / Git Bash `0xC0000022`); static Python AEAD cipher/tamper behavior was verified via Pytest (`test_priority_5d_backup_aes256_gcm_roundtrip_wrong_key_and_tamper`).

---

## 10. Code Quality and Maintainability Findings (Audit G)

- **Formatting & Linting:** `ruff format --check` verified `66` files formatted (`LF`, `100` char line length); `ruff check` passed with 0 issues; `eslint` passed with `--max-warnings 0` (including `jsx-a11y` and `react-hooks`).
- **Strict Typing Scope Gap (`FND-004`):** `tsconfig.json` enforces `"strict": true`, `"noUncheckedIndexedAccess": true`, `"noUnusedLocals": true`, `"noUnusedParameters": true`. On the backend, `mypy --strict app/` passed all **39 source files** when run manually (`MYPY_ALL_APP=0`), whereas `.github/workflows/ci.yml` and `docs/` invoke a partial target list (`app/core app/schemas app/ml app/services app/api/v1/routes app/main.py`, 29 files), unnecessarily omitting `app/models`, `app/api/v1/deps.py`, and `app/api/v1/api.py`.
- **Test Warnings (Existing Pre-Phase-13 Noise):** `frontend/src/tests/a11y.test.tsx` emits non-fatal React `act(...)` async state warnings while still passing all 7 assertions; `vitest` in Windows sandbox prints a fallback `EPERM` probe error for `C:\Users\edhub\package.json` outside workspace before running `jsdom` tests cleanly.

---

## 11. CI/CD Findings (Audit H)

Inspected `.github/workflows/ci.yml` (`186` lines):
- **Strengths:** Valid YAML (`yaml.safe_load`), `permissions: contents: read`, triggers on `push`/`pull_request` to `[main, develop]`, installs with `npm ci` + `requirements-dev.txt`, runs Ruff on `backend/ ml/ scripts/`, runs `mypy --strict`, checks full frontend quality + build, runs Bandit (`-ll -ii`), runs Alembic `upgrade -> downgrade -> upgrade` + `seed_synthetic_database.py` + `pytest` against `postgres:16-alpine`, and runs `docker compose config -q` + `infra/docker-compose.yml config -q`.
- **Gaps (`FND-004` — MEDIUM):**
  1. `backend-tests` has no `redis` service container; live `RedisTokenStore` integration is not exercised in CI (unit tests substitute `InMemoryTokenStore`).
  2. No dependency vulnerability audit (`npm audit --omit=dev` or `pip-audit`) runs in `security-audit`.
  3. Partial `mypy --strict` path list omits `app/models` (`deps.py`, `api.py`), though full `mypy --strict app/` passes cleanly.
  4. Uses floating major tags (`actions/checkout@v4`, `setup-python@v5`, `setup-node@v4`) rather than immutable commit SHAs.
  5. Remote GitHub Actions execution itself was not observed locally (`NOT EXECUTED`).

---

## 12. Documentation Findings (Audit I)

Inspected `README.md`, `docs/DEVELOPMENT_SETUP.md`, `docs/ENVIRONMENT_CONFIGURATION.md`, `docs/REPOSITORY_STRUCTURE.md`, `docs/TESTING_GUIDE.md`, `docs/CONTRIBUTING.md`, and `PHASE_13_IMPLEMENTATION_REPORT.md`:
- **Accurate & Safe:** Clinical non-diagnostic warnings, `DEC-002`/`DEC-003`/`DEC-005` governance boundaries, no unverified clinical/production readiness claims, zero secret leakage, accurate stack inventory (`React 18`, Tailwind CSS, XGBoost, TreeSHAP, PostgreSQL 16, Redis 7.2), accurate SQLite-vs-Postgres test boundaries.
- **Discrepancies Found:**
  1. `docs/DEVELOPMENT_SETUP.md:154` inaccurately claims *"The Vite server proxies/calls `/api/v1/*`"*, whereas `frontend/vite.config.ts` has no proxy (`FND-001`).
  2. `docs/ENVIRONMENT_CONFIGURATION.md` omits `VITE_API_BASE_URL` (used by `apiClient.ts`) (`FND-001`).
  3. `docs/REPOSITORY_STRUCTURE.md:53` cites `002_milestone_04_governance_geo.py`; actual file is `002_milestone_04_governance_and_geo.py` (`FND-006`).
  4. `PHASE_13_IMPLEMENTATION_REPORT.md` records Docker Desktop Engine as `BLOCKED / NOT EXECUTED` at time of commit (`23:37` Nov 25); since then Docker Desktop started (`00:20` Nov 26), stale `heartxai-frontend` was rebuilt, and the 5-container live stack was verified healthy (`FND-006`).

---

## 13. Security Findings (Audit J)

- **Secret & Config Validation:** Zero secrets in git or docs; `.env.example` uses safe local-dev placeholders; `Settings.validate_staging_production_security()` enforces `SECRET_KEY >= 32` chars, rejects 7 insecure substrings, and rejects `DEBUG=true` in `staging`/`production`; `infra/docker-compose.yml` enforces `SECRET_KEY:?` and `SYNTHETIC_DATA_ONLY=true`; `Dockerfile.backend` runs unprivileged (`appuser:10001`).
- **SAST (`bandit -r backend/app -ll -ii`):** `3,470` LOC scanned, `0` skipped lines, **`0 High`**, **`0 Medium`**, `6 Low`.
- **Dependency Vulnerabilities:** `npm audit --omit=dev` = **`0` vulnerabilities**; dev-only `npm audit` = **6 advisories** (`2 critical`, `1 high`, `3 moderate` — `FND-003`). `pip-audit` and `shellcheck` were not installed on host (`NOT EXECUTED`).
- **CI Permissions:** Top-level `permissions: contents: read` properly restricts token scope.

---

## 14. Verification Results (Audit K)

| Test | Exact Command | Execution Result | Evidence | Status |
| :--- | :--- | :--- | :--- | :--- |
| **Git Integrity & Hygiene** | `git fsck --no-progress`, `git status -s`, `git ls-files \| Select-String ...` | Clean repo (`433` files), `0` secret/env/dump matches, `main == origin/main` (`79d791b`) | Direct stdout (`exit 0`) | **PASSED** |
| **Workflow YAML Syntax** | `python -c "import yaml; yaml.safe_load(open('.github/workflows/ci.yml')); yaml.safe_load(open('.pre-commit-config.yaml'))"` | Printed `YAML_OK` | Direct stdout (`exit 0`) | **PASSED** |
| **Compose Config Validation** | `docker compose config -q` & `$env:SECRET_KEY='...'; docker compose -f infra/docker-compose.yml config -q` | Exited `0` (`ROOT_COMPOSE=0`, `INFRA_COMPOSE=0`) *(run outside sandbox)* | Direct stdout | **PASSED** |
| **Live Docker 5-Container Stack** | `docker ps`, `docker inspect`, `curl.exe` on `:80`/`:443` (`/`, `/dashboard`, `/health/live`, `/health/ready`) | `db`, `cache`, `backend`, `frontend` `running (healthy)`; `proxy` up serving HTTP `301` -> HTTPS `200`, `/health/ready` DB+Redis connected | Direct stdout *(run outside sandbox)* | **PASSED** |
| **Python Formatting & Lint** | `ruff format --check backend/ ml/ scripts/` & `ruff check backend/ ml/ scripts/` | `66 files already formatted`; `All checks passed!` | Direct stdout (`exit 0`) | **PASSED** |
| **Python Strict Typing (CI Scope)** | `cd backend && mypy --strict app/core app/schemas app/ml app/services app/api/v1/routes app/main.py` | `Success: no issues found in 29 source files` | Direct stdout (`exit 0`) | **PASSED** |
| **Python Strict Typing (Full `app/`)** | `cd backend && mypy --strict app/` | `Success: no issues found in 39 source files` | Direct stdout (`exit 0`) | **PASSED** |
| **Backend & ML Tests (Local Scope)** | `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` | **`51 passed in 13.98s`**, `0` failed, `0` skipped *(SQLite + `InMemoryTokenStore`)* | Task `task-3498` (`exit 0`) | **PASSED** *(Local Scope)* |
| **ML Reproducibility Audit** | `python -m ml.pipelines.evaluate_model` | Exited `0`, `feature_order_matches_contract: true`, `auroc: 0.9502`, `brier_score: 0.0927` | Task `task-3490` (`exit 0`) | **PASSED** |
| **Bandit SAST Scan** | `bandit -r backend/app -ll -ii` | `0 High`, `0 Medium`, `6 Low` across `3,470` LOC (`0 #nosec`) | Task `task-3498` (`exit 0`) | **PASSED** |
| **Frontend Lockfile & Build** | `cd frontend && npm ci --dry-run && npm run typecheck && npm run lint && npm run build` | `up to date in 2s`; `0` TS errors; `0` ESLint warnings; Vite built (`1773 modules`, `4.84s`) | Task `task-3499` (`exit 0`) | **PASSED** |
| **Frontend Full Tests + A11y** | `cd frontend && npm test` | **`5 files / 24 passed` (`7.74s`)**, `0` failed, `0` skipped | Task `task-3499` (`exit 0`) | **PASSED** |
| **Frontend `test:a11y` Script** | `cd frontend && npm run test:a11y` | Executed `1 passed \| 23 skipped (24)`; skipped `a11y.test.tsx` (`0/7` run) | Task `task-3499` (`FND-005`) | **FAILED** *(Filter Defect)* |
| **Frontend Runtime Dep Audit** | `cd frontend && npm audit --omit=dev` | `found 0 vulnerabilities` (`OMIT_DEV_EXIT=0`) *(run outside sandbox)* | Direct stdout | **PASSED** |
| **Frontend Full Dep Audit** | `cd frontend && npm audit` | `6 vulnerabilities (3 moderate, 1 high, 2 critical)` (`FULL_AUDIT_EXIT=1`) *(run outside sandbox)* | Direct stdout (`FND-003`) | **FAILED** *(Dev-Only CVEs)* |
| **Global `pip check`** | `pip check` (on host global Python `3.11.9`) | Reports version conflicts vs unrelated global packages (`google-adk`, `chromadb`, `mcp`, `streamlit`, `sklearn-compat`) | Task `task-3498` (`FND-002`) | **FAILED** *(Unisolated Global Env)* |
| **Shell Script Syntax (`bash -n`)** | `bash -n infra/scripts/*.sh` | Blocked on Windows host inside sandbox (`WSL E_ACCESSDENIED`, Git Bash `0xC0000022`) | Direct stdout (`FND-008`) | **BLOCKED** |
| **Playwright E2E / `pip-audit` / GHA Cloud** | — | No `@playwright/test` installed (`tests/e2e`); `pip-audit` absent; GHA remote runner offline | Audit inspection (`FND-004`) | **NOT EXECUTED** |

---

## 15. Findings Register

### `FND-001` — MEDIUM: Missing Vite `/api` Dev Proxy & Undocumented `VITE_API_BASE_URL`
- **Affected Files:** `frontend/vite.config.ts`, `.env.example`, `docs/DEVELOPMENT_SETUP.md:154`, `docs/ENVIRONMENT_CONFIGURATION.md`
- **Evidence:** `docs/DEVELOPMENT_SETUP.md` states *"The Vite server proxies/calls `/api/v1/*`"*, whereas `frontend/vite.config.ts` (19 lines) configures no `server.proxy`. Meanwhile `frontend/src/services/apiClient.ts:4-6` reads `import.meta.env?.VITE_API_BASE_URL ?? '/api/v1'`, which is absent from `.env.example` and `docs/ENVIRONMENT_CONFIGURATION.md`.
- **Reproduction:** Start `uvicorn` on `:8000` and `npm run dev` on `:5173` without Docker/Nginx; frontend `fetch('/api/v1/...')` requests go to `:5173` instead of `:8000`.
- **Impact:** Breaks non-Docker local frontend-to-backend API calls unless the developer manually configures `VITE_API_BASE_URL`.
- **Recommended Correction:** Add `server: { proxy: { '/api': 'http://localhost:8000', '/health': 'http://localhost:8000' } }` to `frontend/vite.config.ts` and document optional `VITE_API_BASE_URL` in `.env.example` and `docs/ENVIRONMENT_CONFIGURATION.md`.

### `FND-002` — MEDIUM: Runtime `requirements.txt` Still Bundles Test Tooling & Unpinned Upper Bounds; Global Python Used Locally
- **Affected Files:** `backend/requirements.txt:36-39`, `infra/docker/Dockerfile.backend:9-10`, local host environment
- **Evidence:** `backend/requirements.txt` still declares `pytest==9.0.3`, `pytest-asyncio>=0.23.0`, and `pytest-cov>=5.0.0` (bundled into `infra-backend` runtime image) plus unpinned `>=` ranges; `backend/.venv` is absent locally, and `pip check` fails against pre-existing global packages (`google-adk`, `chromadb`, `mcp`, `streamlit`, `sklearn-compat`).
- **Reproduction:** Run `pip check` in the host global Python environment or inspect `backend/requirements.txt:36-39`.
- **Impact:** Increases runtime Docker image surface area and leaves runtime builds sensitive to upstream minor/major releases; global host installs risk future dependency clashes.
- **Recommended Correction:** Move `pytest`, `pytest-asyncio`, and `pytest-cov` from `backend/requirements.txt` to `backend/requirements-dev.txt`, generate a pinned constraints/lock file (`pip-compile` or `uv`), and use a dedicated `backend/.venv` locally.

### `FND-003` — MEDIUM: Six Known Vulnerabilities (`2 Critical`, `1 High`, `3 Moderate`) in Frontend Dev Dependencies
- **Affected Files:** `frontend/package.json`, `frontend/package-lock.json` (`vitest`, `tinypool`, `vite`, `esbuild`, `@vitest/mocker`, `vite-node`)
- **Evidence:** `npm audit --omit=dev` returns `0` vulnerabilities, while `npm audit` returns `6 vulnerabilities (3 moderate, 1 high, 2 critical)` requiring semver-major upgrades (`vite@8.3.8`, `vitest@5.1.2`).
- **Reproduction:** Run `cd frontend && npm audit`.
- **Impact:** Zero production runtime exposure (static Nginx bundle unaffected), but local dev server / Vitest workers expose known CVEs if bound publicly or executed on untrusted workspaces.
- **Recommended Correction:** Schedule a dedicated dependency-upgrade PR (`vite@8+`, `vitest@5+`, regression-tested via Vitest & build) in Phase 14+ when the major-version freeze is lifted.

### `FND-004` — MEDIUM: CI Pipeline Gaps (`backend-tests` Lacks Redis, Partial `mypy` Scope, No Dep Audit, Unwired Playwright E2E)
- **Affected Files:** `.github/workflows/ci.yml:46,116-170`, `tests/e2e/synthetic_patient_journey.spec.ts`
- **Evidence:** `ci.yml` omits a Redis 7.2 service container in `backend-tests`, restricts `mypy --strict` to 29 of 39 `app/` files (omitting `app/models`, `deps.py`, `api.py` despite `mypy --strict app/` passing all 39), lacks `npm audit --omit=dev` / `pip-audit`, and omits Playwright E2E (`@playwright/test` is not in any `package.json`).
- **Reproduction:** Inspect `.github/workflows/ci.yml` and run `mypy --strict app/`.
- **Impact:** Live `RedisTokenStore` flows and E2E browser journeys are not exercised automatically on PRs; partial `mypy` list could hide future `app/models` regressions.
- **Recommended Correction:** Expand CI `mypy --strict` target to `app/`, add `redis:7.2-alpine` service & `npm audit --omit=dev` step to `.github/workflows/ci.yml`, pin action tags to commit SHAs, and wire `@playwright/test` + `playwright.config.ts` if E2E CI gating is desired.

### `FND-005` — LOW: `npm run test:a11y` Filter Skips 23 of 24 Tests (`0/7` Dedicated Axe Route Tests Run)
- **Affected Files:** `frontend/package.json:15`, `frontend/src/tests/a11y.test.tsx`
- **Evidence:** `npm run test:a11y` (`vitest run --testNamePattern=accessibility`) executed `1 passed | 23 skipped (24)`, skipping all 7 route tests in `a11y.test.tsx` (which use `"axe-core WCAG audit"`, not `"accessibility"`).
- **Reproduction:** Run `cd frontend && npm run test:a11y`.
- **Impact:** Developers running `npm run test:a11y` directly get false confidence that route-level axe checks executed (`npm test` still runs all 24 tests).
- **Recommended Correction:** Update `package.json` `"test:a11y"` to `"vitest run src/tests/a11y.test.tsx -t axe"`.

### `FND-006` — LOW: Minor Template & Documentation Discrepancies
- **Affected Files:** `.env.example:25-26`, `docs/ENVIRONMENT_CONFIGURATION.md`, `docs/REPOSITORY_STRUCTURE.md:53`, `PHASE_13_IMPLEMENTATION_REPORT.md`
- **Evidence:** `.env.example` includes unused `BACKEND_PORT=8000` and `FRONTEND_PORT=5173`; `docs/REPOSITORY_STRUCTURE.md` cites `002_milestone_04_governance_geo.py` instead of actual `002_milestone_04_governance_and_geo.py`; `PHASE_13_IMPLEMENTATION_REPORT.md` records the earlier pre-startup Docker Engine outage note.
- **Reproduction:** Compare files against `git ls-files` and `git grep`.
- **Impact:** Minor developer confusion; no runtime failure.
- **Recommended Correction:** Remove or wire `BACKEND_PORT`/`FRONTEND_PORT`, fix migration filename typo in `docs/REPOSITORY_STRUCTURE.md`, and optionally append a brief note noting live Docker verification completed at `00:24` Nov 26.

### `FND-007` — LOW: Host Port `5432` Collision Requires Port Override on Multi-Project Workstations
- **Affected Files:** `docker-compose.yml:20`
- **Evidence:** Root `docker-compose.yml` defaults PostgreSQL to `5432`, colliding with running `ai_reviewer_db` (`5432`), requiring `compose-ports.override.yml` (`15432`, `16379`) for the active `infra` stack.
- **Recommended Correction:** Keep `POSTGRES_PORT`/`REDIS_PORT` guidance prominent and document running `infra/docker-compose.yml` port overrides cleanly in `.env` when sharing a host.

### `FND-008` — INFORMATIONAL: Local Sandbox & Windows Shell Tooling Constraints
- **Evidence:** `bash -n infra/scripts/*.sh` is blocked inside Windows tool sandboxes (`WSL E_ACCESSDENIED` / Git Bash `0xC0000022`); `vitest` logs a benign `EPERM` probe warning for parent `C:\Users\edhub\package.json` before passing all 24 tests; `a11y.test.tsx` logs non-fatal React `act(...)` warnings. No functional defect in source code.

---

## 16. Risk Assessment

- **Overall Foundation Risk Level:** **LOW–MODERATE** (zero critical security/secret/integrity exposure; production runtime packages have 0 npm CVEs).
- **Highest Operational Risk:** A developer following native non-Docker `npm run dev` instructions without Docker/Nginx will encounter failed `/api/v1/*` requests until `vite.config.ts` proxy or `VITE_API_BASE_URL` is added (`FND-001`).
- **Governance & Clinical Risk:** **LOW / CONTROLLED** — `SYNTHETIC_DATA_ONLY=true`, RFC 2606 domain checks, fail-closed staging/prod `Settings`, and non-diagnostic `Task A` boundaries (`DEC-002`/`003`/`005`) are preserved intact.

---

## 17. Acceptance Criteria Evaluation (Audit L)

| # | Criterion | Outcome | Rationale |
| :--- | :--- | :---: | :--- |
| 1 | Repository inspected and organized | **PASSED** | Clean 8-subsystem layout verified (`433` files) |
| 2 | Development setup reproducible | **PARTIALLY PASSED** | Compose & Pytest/Vite builds reproducible; native non-Docker `npm run dev` proxy gap (`FND-001`) |
| 3 | Environment configuration safe and documented | **PARTIALLY PASSED** | Zero secrets exposed, fail-closed rules enforced; `VITE_API_BASE_URL` missing & 2 unused ports (`FND-001`, `FND-006`) |
| 4 | Dependency manifests and lockfiles consistent | **PARTIALLY PASSED** | `npm ci --dry-run` clean & 0 runtime CVEs; `pytest*` in runtime `requirements.txt` & 6 dev npm CVEs (`FND-002`, `FND-003`) |
| 5 | Development scripts work | **PARTIALLY PASSED** | Core build/test/lint/SAST scripts pass; `test:a11y` filter defect (`FND-005`) & missing E2E runner (`FND-004`) |
| 6 | Code quality configuration functional | **PASSED** | Ruff, ESLint (`max-warnings 0`), `tsc --noEmit`, `mypy --strict` (all 39 `app/` files), Bandit all functional |
| 7 | CI/CD foundation valid | **PARTIALLY PASSED** | Valid YAML, triggers, least-privilege perms; missing Redis service, dep audit, full `mypy` path & E2E (`FND-004`) |
| 8 | Documentation matches actual implementation | **PARTIALLY PASSED** | Major architecture/governance claims accurate; Vite proxy claim & `002_` filename mismatch (`FND-001`, `FND-006`) |
| 9 | Available verification checks pass | **PASSED** *(Local + Live Docker)* | `51/51` Python+ML tests, `24/24` Frontend tests, Vite build, Bandit, Compose config & 5-container live stack healthy |
| 10 | Repository hygiene satisfactory | **PASSED** | Clean git state, `git fsck` exit `0`, zero sensitive files tracked |
| 11 | Existing functionality not broken | **PASSED** | App logic, DB migrations (`001`–`003`), ML model metrics (`0.9502` AUROC), and live endpoints unaffected |
| 12 | Required Phase 13 deliverables exist & accurate | **PASSED** | All deliverables present; minor documentation updates noted |

---

## 18. Remaining Blockers

1. **Non-Blocking Tracked Defects (`FND-001`–`FND-006`):** None prevent Phase 14 work, provided developers use Nginx/Compose (`https://127.0.0.1`) or configure Vite `/api` proxy first when running native `npm run dev`.
2. **Unexecuted Remote / Missing Harnesses:** Remote GitHub Actions runner execution, Linux `shellcheck` / `bash -n` on `infra/scripts/*.sh`, `pip-audit`, and `@playwright/test` E2E execution were not runnable in this local Windows environment without modifying files/installing tools.

---

## 19. Recommended Corrective Actions (Ordered by Priority)

1. **`[MEDIUM — Before Native Dev Work]` (`FND-001`):** Add `server.proxy` (`/api` & `/health` -> `http://localhost:8000`) to `frontend/vite.config.ts` and document `VITE_API_BASE_URL` in `.env.example` and `docs/ENVIRONMENT_CONFIGURATION.md`.
2. **`[MEDIUM — Hardening]` (`FND-002`):** Remove `pytest`, `pytest-asyncio`, and `pytest-cov` from `backend/requirements.txt` (already in `requirements-dev.txt`), adopt a dedicated `backend/.venv` locally, and generate a pinned Python lockfile.
3. **`[MEDIUM — CI Hardening]` (`FND-004`):** Update `.github/workflows/ci.yml` to run `mypy --strict app/`, add a `redis:7.2-alpine` service in `backend-tests`, run `npm audit --omit=dev` (and `pip-audit`), and pin GitHub Action versions by SHA.
4. **`[MEDIUM — Scheduled Upgrade]` (`FND-003`):** Plan a semver-major dev-tooling upgrade PR (`vite@8.x`, `vitest@5.x`) once Phase 13 dependency freeze lifts.
5. **`[LOW — Quick Cleanup]` (`FND-005`, `FND-006`):** Fix `"test:a11y"` script pattern in `frontend/package.json` (`vitest run src/tests/a11y.test.tsx`), remove unused `BACKEND_PORT`/`FRONTEND_PORT` (or wire them), and fix `002_milestone_04_governance_and_geo.py` in `docs/REPOSITORY_STRUCTURE.md`.

---

## 20. Final Phase 13 Decision & Next-Phase Readiness (Phase 14)

### Final Phase Gate Decision
**`OPTION B — PHASE 13 CONDITIONALLY APPROVED`**

**Evidence Basis:** Zero `CRITICAL` and zero `HIGH` defects remain. Core repository integrity, secret hygiene, fail-closed security configuration, Python & frontend type/lint/build/test pipelines, Bandit SAST, runtime dependency hygiene (`0` runtime CVEs), and live 5-container Docker Compose health all **PASSED** upon independent re-verification. Four `MEDIUM` and three `LOW` findings (`FND-001`–`FND-007`) require tracked cleanup but do **not** break Phase 14 prerequisites.

### Next-Phase Readiness — Phase 14: Frontend and Backend Project Scaffolding
| Readiness Dimension | Assessment |
| :--- | :--- |
| **Stable Frontend Development** | **READY** (`tsc --noEmit`, ESLint `--max-warnings 0`, Vitest + `vitest-axe`, Vite build passing cleanly; add Vite proxy `FND-001` if developing outside Compose/Nginx) |
| **Stable Backend Development** | **READY** (FastAPI structure, `ruff`, `mypy --strict` across all 39 `app/` files, `bandit`, SQLAlchemy/Pydantic contracts verified) |
| **Clear Application Configuration** | **READY** (Fail-closed `Settings`, `.env.example` mostly complete except `VITE_API_BASE_URL` & 2 unused port vars) |
| **Reliable Dependency Installation** | **READY (with condition)** (`npm ci` locked & `0` runtime CVEs; isolate host Python into `backend/.venv` and separate `pytest*` out of runtime `requirements.txt`) |
| **Database Integration** | **READY** (Alembic `001`–`003`, `UUIDv7`, Postgres 16 container `healthy` and connected on `/health/ready`) |
| **Test Execution** | **READY** (`51/51` Pytest + `24/24` Vitest verified; fix `test:a11y` filter) |
| **CI Checks** | **READY (with hardening backlog)** (YAML & Compose configs valid; add Redis service & full `mypy` scope in follow-up) |
| **Maintainable Project Organization** | **READY** (Clear subsystem separation; existing Milestone 01–20 scaffolding cleanly mapped) |

**Conclusion:** **Phase 14 may safely begin**, with remediation of `FND-001`, `FND-002`, `FND-004`, and `FND-005`/`FND-006` tracked as an immediate cleanup task.

---

## 21. Post-Audit Remediation & Final Sign-Off Update (26 November 2026)

Following user approval of the recommended Phase 13 cleanup (`FND-001`–`FND-006`), the following targeted fixes were implemented and verified without modifying ML models, database schemas, auth/consent logic, or upgrading semver-major dependencies:

| Finding | Remediation Applied | Post-Fix Verification Evidence | Status |
| :--- | :--- | :--- | :--- |
| **`FND-001`** | Added `/api` and `/health` Vite `server.proxy` rules in `frontend/vite.config.ts`; documented optional `VITE_API_BASE_URL` in `.env.example` & `docs/ENVIRONMENT_CONFIGURATION.md` | `npm run typecheck`, `npm run lint`, `npm run build` passed (`6.92s`) | **REMEDIATED** |
| **`FND-002`** *(Partial)* | Moved `pytest`, `pytest-asyncio`, and `pytest-cov` out of runtime `backend/requirements.txt` into `backend/requirements-dev.txt` *(host `backend/.venv` isolation & lockfile compilation deferred to developer setup)* | `pip` runtime manifest clean; `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -q` **51 passed** (`18.72s`) | **REMEDIATED** *(Manifest)* |
| **`FND-003`** | Kept `vite`/`vitest` untouched under Phase 13 major-version freeze; verified runtime bundle remains clean | `npm audit --omit=dev --package-lock-only` returned **`0 vulnerabilities`** (`6` dev-only CVEs remain tracked for Phase 14+) | **DEFERRED (Intentional)** |
| **`FND-004`** *(Core)* | Expanded `.github/workflows/ci.yml` `mypy --strict` to `app/`, added `redis:7.2-alpine` service + `REDIS_URL` to `backend-tests`, added `npm audit --omit=dev --package-lock-only` to `security-audit` *(remote GHA execution & Playwright harness remain deferred)* | `CI_YAML_OK`; `mypy --strict app/` passed all **39 source files**; `npm audit --omit=dev --package-lock-only` passed | **REMEDIATED** *(CI Config)* |
| **`FND-005`** | Updated `frontend/package.json` `"test:a11y"` script from `--testNamePattern=accessibility` to `vitest run src/tests/a11y.test.tsx` | `npm run test:a11y` executed **`Test Files 1 passed (1)` / `Tests 7 passed (7)`** (0 skipped) | **REMEDIATED** |
| **`FND-006`** | Removed unused `BACKEND_PORT`/`FRONTEND_PORT` from `.env.example`; fixed `002_milestone_04_governance_and_geo.py` filename in `docs/REPOSITORY_STRUCTURE.md`; updated `mypy --strict app/` docs & report links in `README.md`, `docs/TESTING_GUIDE.md`, `docs/CONTRIBUTING.md` | Verified via `ruff`, `mypy --strict app/`, `npm test` (`24/24`), and `docker compose config -q` (`POST_FIX_INFRA_OK`) | **REMEDIATED** |

**Updated Phase 14 Readiness Verdict:** With `FND-001`, runtime manifest separation (`FND-002`), CI `mypy`/`Redis`/runtime dep-audit alignment (`FND-004`), `test:a11y` (`FND-005`), and documentation parity (`FND-006`) all resolved and re-verified, **HeartXAI 2.0 is ready to proceed cleanly into Phase 14**.
