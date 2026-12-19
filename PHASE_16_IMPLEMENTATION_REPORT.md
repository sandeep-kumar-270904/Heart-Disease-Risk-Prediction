# HeartXAI 2.0 — Phase 16 Implementation Report
## Authentication, Sessions, Fail-Closed Redis & RBAC Verification & Hardening (M05–M07)

**Project:** HeartXAI 2.0  
**Phase:** 16 — Auth, Sessions, Fail-Closed Redis & RBAC Hardening (`M05–M07`)  
**Branch:** `main`  
**Baseline Commit:** `ecf4f564fc7eae3107aad4bc0f1dd82dee74e1cd`  
**Report Date:** 19 December 2026  

---

## A. Executive Summary

Phase 16 audited and hardened all authentication, session lifecycle, token revocation, role-based access control (RBAC), and frontend auth routing layers (`M05–M07`) while preserving all database schemas (`001`–`003`), ML artifacts (`v2.0.0`), and governance boundaries (`DEC-001`–`DEC-005`).

Specifically, Phase 16 resolved **five concrete security and session defects** discovered directly in source code:
1. **Frontend Sign-Out Session Revocation (`AppShell.tsx`):** `handleLogout` previously cleared only local Zustand memory (`clearSession()`) without calling `POST /api/v1/auth/logout`, leaving the `HttpOnly` refresh cookie, Redis refresh family, and active access JWT valid until expiry. Fixed `handleLogout` to invoke `POST /api/v1/auth/logout` cleanly before clearing local state.
2. **Strict Access JWT Type Rejection (`backend/app/core/security.py`):** `decode_access_token()` previously only rejected non-`None` mismatched `type` claims (`if token_type is not None and token_type != "access"`). Updated to require `token_type == "access"` strictly, rejecting tokens lacking a valid `type` claim.
3. **Refresh Cookie Deletion Attributes (`backend/app/api/v1/routes/auth.py`):** Aligned `response.delete_cookie(...)` on `/logout` with `_set_refresh_cookie(...)` (`httponly=True`, `samesite="lax"`, `secure=settings.ENVIRONMENT in {"staging", "production"}`) so staging/production HTTPS browsers reliably evict the `HttpOnly` refresh cookie.
4. **Partial Login Cleanup, Redirect Guard & Country Sync (`LoginPage.tsx`, `authStore.ts`):** If `GET /api/v1/auth/me` fails after `/auth/login`, `LoginPage` now calls `clearSession()` so no half-authenticated state persists; `location.state.from` is constrained to safe single-slash app-relative paths; and `useAuthStore.setSession` synchronizes `countryCode` (`US`/`IN`/`GB`) with the authenticated user's `country_code`.
5. **Expanded Security & Auth Regression Coverage (`test_auth.py`, `shell-and-auth.test.tsx`):** Added tests for token-type confusion (refresh token as Bearer & access token as refresh cookie), missing refresh cookies, post-suspension refresh family invalidation, `Sign Out` -> `POST /auth/logout` dispatch, and `LoginPage` partial-session cleanup.

---

## B. Audit Coverage Inventory (`M05–M07`)

| Layer | Inspected Files | Verified Controls |
| :--- | :--- | :--- |
| **Cryptographic Auth** | `backend/app/core/security.py` | RFC 9106 Argon2id (`64 MB`, `t=3`, `p=4`), short-lived HS256 access JWT (`15m`), family-tracked refresh JWT (`7d`), strict `type` checks |
| **Fail-Closed Redis** | `backend/app/core/redis_client.py` | Retry with backoff then HTTP `503 ServiceUnavailableError` (`fail-closed`); immediate entire-family deletion on refresh replay |
| **Auth Service & Routes** | `backend/app/services/auth_service.py`, `backend/app/api/v1/routes/auth.py`, `backend/app/api/v1/deps.py` | RFC 2606 `@example.{com,org,net}` synthetic gate, Argon2id check, `require_role` RBAC normalization (`ADMIN` $\rightarrow$ `ADMINISTRATOR`), cookie security flags |
| **Frontend Auth & Shell** | `frontend/src/features/auth/{Login,Register}Page.tsx`, `frontend/src/components/layout/AppShell.tsx`, `frontend/src/stores/authStore.ts`, `frontend/src/services/apiClient.ts`, `frontend/src/routes/ProtectedRoute.tsx` | Memory-only JWT (`no localStorage`), single-flight silent `401` refresh, server-backed logout revocation, safe relative redirects, synthetic environment banner |

---

## C. Changes Implemented

| File | Change | Security / Reliability Purpose |
| :--- | :--- | :--- |
| [`backend/app/core/security.py`](./backend/app/core/security.py) | Tightened `decode_access_token` to require `payload.get("type") == "access"` strictly | Blocks tokens missing explicit `"type": "access"` claim |
| [`backend/app/api/v1/routes/auth.py`](./backend/app/api/v1/routes/auth.py) | Passed `httponly=True, samesite="lax", secure=...` to `response.delete_cookie` in `/logout` | Ensures `Secure` cookie eviction in HTTPS staging/production |
| [`frontend/src/components/layout/AppShell.tsx`](./frontend/src/components/layout/AppShell.tsx) | Updated `handleLogout` to call `POST /api/v1/auth/logout` inside `try/finally` before `clearSession()` | Ensures Sign Out revokes Redis family, blacklists active JTI, and clears refresh cookie |
| [`frontend/src/features/auth/LoginPage.tsx`](./frontend/src/features/auth/LoginPage.tsx) | Added `clearSession()` in `catch` if `/auth/me` fails and validated internal `redirectTarget` (`startsWith('/') && !startsWith('//')`) | Prevents half-logged-in UI state on `/auth/me` errors and blocks protocol-relative redirect targets |
| [`frontend/src/stores/authStore.ts`](./frontend/src/stores/authStore.ts) | Synced `countryCode` when `user.country_code` is `'US' \| 'IN' \| 'GB'` | Keeps UI units & `X-HeartXAI-Country` header consistent with authenticated user profile |
| [`backend/tests/test_auth.py`](./backend/tests/test_auth.py) | Added `test_token_type_confusion_and_inactive_user_revocation` | Verifies cross-token rejection, missing cookie 401, and Redis family wipe upon account suspension |
| [`frontend/src/components/__tests__/shell-and-auth.test.tsx`](./frontend/src/components/__tests__/shell-and-auth.test.tsx) | Added `Sign Out -> POST /auth/logout` test and `LoginPage` `/auth/me` failure cleanup test | Prevents regressions in session revocation and login error recovery |

---

## D. Post-Edit Verification Results

All checks below ran directly **after** final formatting and code edits:

| Check | Command | Observed Outcome | Status |
| :--- | :--- | :--- | :--- |
| **Python Format & Lint** | `ruff format --check backend/ ml/ scripts/` & `ruff check backend/ ml/ scripts/` | `66 files already formatted`; `All checks passed!` | **PASSED** |
| **Python Strict Typing** | `cd backend && mypy --strict app/` | `Success: no issues found in 39 source files` | **PASSED** |
| **Bandit SAST** | `bandit -r backend/app -ll -ii` | `0 High`, `0 Medium`, `6 Low` across `3,476` LOC (`0 #nosec`) | **PASSED** |
| **Backend & ML Test Suite** | `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` | **`53 passed in 13.59s`**, `0` failed, `0` skipped *(SQLite + `InMemoryTokenStore` local scope)* | **PASSED** *(Local Scope)* |
| **Frontend Type Check** | `cd frontend && npm run typecheck` | Passed (`0` errors) | **PASSED** |
| **Frontend ESLint (`a11y`)** | `cd frontend && npm run lint` | Passed (`0` warnings) | **PASSED** |
| **Dedicated Route A11y** | `cd frontend && npm run test:a11y` | **`1 passed (1)` file / `7 passed (7)` tests** | **PASSED** |
| **Full Frontend Test Suite** | `cd frontend && npm test` | **`5 passed (5)` files / `27 passed (27)` tests** in `5.67s` (`0` `act(...)` warnings) | **PASSED** |
| **Frontend Production Build** | `cd frontend && npm run build` | `1773 modules transformed`; built in `4.79s` (`dist/assets/index-CI7dEZH8.js 427.51 kB`) | **PASSED** |
| **Live Redis 7.2 Container** | — | Docker Desktop engine stopped on host; live Redis 7.2 behavior remains previously verified in `CONTROLLED_LIVE_INTEGRATION_VERIFICATION_REPORT.md` | **NOT EXECUTED** *(Offline Host Daemon)* |

---

## E. Phase 16 Completion Decision

**Decision: `COMPLETED`** *(Auth, Sessions, Fail-Closed Redis & RBAC Hardening across M05–M07)*
