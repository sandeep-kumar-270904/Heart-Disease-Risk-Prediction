# HeartXAI 2.0 — Live Full-Stack & E2E Verification Report

**Project:** HeartXAI 2.0  
**Branch:** `main`  
**Verified Commit:** `53c910e339920eb0f99a81c2a057df4db7a14af5`  
**Report Date:** 24 December 2026  

---

## A. Executive Summary

Following Phase 18 (`M17–M20`) completion, Docker Desktop came online on the host and the previously blocked full-stack runtime verification suite was executed end-to-end against rebuilt container images of the `53c910e` codebase:

- **Rebuilt 5-Service Compose Stack (`infra/docker-compose.yml`):** Rebuilt `infra-frontend:latest` and `infra-backend:latest` on `53c910e`, recreated `heartxai-proxy`, `heartxai-frontend`, `heartxai-backend`, `heartxai-staging-db`, and `heartxai-staging-cache`, and verified `Health=healthy` (`FailingStreak=0`) on all healthchecked services.
- **Live PostgreSQL 16 + Alembic Integration (`53 passed`):** Ran `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` directly against a live `postgres:16-alpine` instance (`TEST_DATABASE_URL`), passing all `53/53` backend and ML tests including full `alembic upgrade head -> downgrade base -> upgrade head` and 14-table ORM schema parity verification. Also ran `alembic upgrade head` (`003_remediation_round_01`) and `seed_synthetic_database.py` inside the live staging database.
- **Live Redis 7.2 Token Family & Fail-Closed Integration:** Verified live `RedisTokenStore` rotation, replay detection wiping the entire token family (`AuthenticationError` / HTTP `401`), access-token JTI blacklisting, and fail-closed `ServiceUnavailableError` when Redis is unreachable — both directly against Redis `7.2-alpine` and via HTTP `/api/v1/auth/login` + `/refresh` cookies over Nginx TLS.
- **Nginx Edge TLS, Security Headers & Rate Limiting:** Verified HTTP `:80 -> 301 https://127.0.0.1/`, HTTP `/health/live`, HTTPS `/dashboard` SPA deep-link `200 OK` with `Strict-Transport-Security`, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, and `Content-Security-Policy`, HTTPS `/health/ready` (`database=connected`, `redis=connected`, `model_version=v2.0.0`, `synthetic_data_only=true`), and active Nginx request rate limiting (`503` on burst >20).
- **Playwright Headless Chromium E2E Journey (`8/8` Steps):** Executed the synthetic patient end-to-end journey against `https://127.0.0.1`: registration -> login -> 5-step intake wizard -> Task A results (explicitly no 10-year risk prediction) -> TreeSHAP accessible table -> Counterfactual simulation -> sealed `.pdf` download -> Care Directory -> sign-out.
- **Live HTTPS Governance, RBAC & Consent Regression:** Verified RFC 2606 email restriction (`422`), unconfirmed synthetic intake rejection (`422`), `confidence_interval_*` omission, 72h patient-to-clinician consent grant/revoke enforcement (`403 -> 200 -> 403`) across assessment view, SHAP, counterfactual simulation, and PDF export, disabled free-text clinical notes (`422` + `CLINICAL_NOTE_BLOCKED_DEC005` audit row), and Phase 18 Admin RBAC & self-suspension protection (`409 Conflict`).
- **Live AES-256-GCM Encrypted Backup & Disposable Restore:** Verified `pg_dump` -> `gzip -9` -> `scripts/backup_aead.py encrypt` (`6,581` bytes), wrong-key rejection (`rc=1`), ciphertext tamper rejection (`rc=1`), full restore into a disposable `heartxai_restore_verify` database with identical table row counts (`3|10|3|3|0`), and zero leftover plaintext/temporary dumps.
- **Live Concurrent HTTPS Throughput via Nginx TLS (`100` requests / `10` workers):** `0` errors, **`327.2 RPS`**, median `26.44 ms`, `p95 = 46.56 ms` against `/health/live`.

---

## B. Verification Matrix

| Verification Area | Command / Scope | Observed Evidence | Status |
| :--- | :--- | :--- | :--- |
| **5-Container Stack Build & Health** | `docker compose -f infra/docker-compose.yml up -d --build --wait` | `heartxai-frontend`, `heartxai-backend`, `heartxai-staging-db`, `heartxai-staging-cache` all `Health=healthy`, `FailingStreak=0` | **PASSED** |
| **Edge TLS, Headers & SPA Routing** | `curl.exe` checks on `:80` & `:443` (`/`, `/dashboard`, `/health/live`, `/health/ready`, `/api/v1/directory/countries`) | `:80` redirects `301 -> https://127.0.0.1/`; `/dashboard` returns `200 OK` with HSTS/CSP/XFO/nosniff; `/health/ready` reports DB+Redis connected | **PASSED** |
| **PostgreSQL 16 Full Pytest Suite** | `TEST_DATABASE_URL=postgresql://...@localhost:25432/heartxai_test pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` | **`53 passed in 40.61s`**, `0` failed, `0` skipped | **PASSED** |
| **Redis 7.2 Rotation, Replay & Fail-Closed** | `RedisTokenStore("redis://localhost:26379/0")` & live HTTPS `/auth/login` + `/auth/refresh` | `REDIS_REPLAY_DETECTED_OK`, `REDIS_FAMILY_WIPED_OK`, `REDIS_BLACKLIST_OK`, `REDIS_FAIL_CLOSED_OK: ServiceUnavailableError`, `LIVE_HTTP_REFRESH_ROTATION_OK`, `LIVE_HTTP_REPLAY_FAMILY_WIPE_OK` | **PASSED** |
| **Headless Chromium E2E Journey** | Playwright `chromium-1248` (`https://127.0.0.1`) running `tests/e2e/synthetic_patient_journey.spec.ts` flow + PDF download + Directory + Logout | `E2E_STEP_1_REGISTER_OK` through `E2E_STEP_8_LOGOUT_OK`, `E2E_ALL_PASSED` (downloaded `heartxai_assessment_*.pdf`) | **PASSED** |
| **Live HTTPS Governance, Consent & Admin 409** | `httpx` client tests across Patient, Clinician, Admin over TLS proxy | `LIVE_HTTP_NON_EXAMPLE_DOMAIN_REJECTED_422`, `LIVE_HTTP_UNCONFIRMED_SYNTHETIC_ASSESSMENT_422`, `LIVE_HTTP_CONSENT_AND_NOTES_BOUNDARY_OK note_status=422`, `LIVE_HTTP_ADMIN_RBAC_AUDIT_AND_SELF_SUSPENSION_409_OK audit_matches=2` | **PASSED** |
| **Live Encrypted PostgreSQL Backup & Restore** | `pg_dump` -> `gzip` -> `scripts/backup_aead.py` -> restore to `heartxai_restore_verify` | `BACKUP_ENCRYPT_OK bytes=6581`, `WRONG_KEY_REJECT_OK rc=1`, `TAMPER_DETECT_OK rc=1`, `DISPOSABLE_RESTORE_PARITY_OK counts=3|10|3|3|0`, `CLEANUP_OK` | **PASSED** |
| **Live Concurrent HTTPS Load (`10` Workers)** | 10-worker `ThreadPoolExecutor` (`n=100`) targeting `https://127.0.0.1/health/live` | `LIVE_HTTPS_LOAD_OK n=100 workers=10 errors=0 rps=327.2 p50_ms=26.44 p95_ms=46.56` | **PASSED** |
| **Host `k6` & `pip-audit` CLIs** | `Get-Command k6`, `pip-audit --version` | Neither standalone binary is installed on the Windows host (superseded locally by Python concurrent HTTPS load check + Bandit + `npm audit --omit=dev`) | **NOT EXECUTED** *(CLI Not Installed)* |

---

## C. Remaining Scope Notes & Operational Boundaries

1. **TLS Certificate Scope:** Nginx TLS verification used the isolated self-signed development certificate in temporary scratch storage (`TLS_CERT_DIR`); publicly trusted CA certificates (Let's Encrypt / ACME) remain part of external VPS provisioning (`DEC-001`) and no public deployment was executed.
2. **Test Environment Hygiene:** Temporary dev compose containers (`heartxai-db`, `heartxai-cache`, `heartxai_postgres_data`, `heartxai_redis_data`) and disposable restore database `heartxai_restore_verify` were removed cleanly (`docker compose down -v`, `DROP DATABASE`).
3. **Standalone Tooling Notes:** `k6` CLI (`infra/scripts/load_test.js`) and `pip-audit` CLI are not pre-installed on this Windows workstation; if strict CLI-specific runs are required outside CI, run via `grafana/k6` Docker or install `pip-audit` in a clean virtualenv.
