# HeartXAI 2.0 — Phase 17 Implementation Report
## Clinical Intake, ML Inference, TreeSHAP, Counterfactuals, 72h Consent & PDF Export Hardening (`M08–M16`)

**Project:** HeartXAI 2.0  
**Phase:** 17 — Intake, ML Serving, XAI, Consent Portal, Directory & PDF Export Hardening (`M08–M16`)  
**Branch:** `main`  
**Baseline Commit:** `04df807086a0b7cf70e4688c237d3c45a9558c95`  
**Report Date:** 24 December 2026  

---

## A. Executive Summary

Phase 17 audited and hardened the clinical intake (`M08`), Task A XGBoost inference (`M11`), TreeSHAP attribution (`M12`), constrained counterfactual exploration (`M13`), ReportLab PDF export (`M14`), regional directory (`M15`), and 72-hour consent portal (`M16`) workflows without altering trained model artifacts (`v2.0.0`), database schemas (`001`–`003`), or governance guardrails (`DEC-001`–`DEC-005`).

Specifically, Phase 17 resolved **seven concrete implementation, safety, and UX defects** directly identified in source files:
1. **TreeSHAP Missing-Value Imputer Parity (`backend/app/ml/shap_service.py`):** Passed `imputers=art.get("training_fold_imputers")` into `dto_to_feature_vector(...)` so TreeSHAP always evaluates the identical imputed 13-feature vector used by `InferenceService.predict()` when optional `major_vessels` or `thallium_stress` inputs are `None`.
2. **Real Biomarker Units Restored on `/assessments/{id}/shap` (`backend/app/services/assessment_service.py`):** Replaced hardcoded `unit="units"` in `get_assessment_shap()` with exact metadata lookup from `FEATURE_DISPLAY_METADATA` (`"years"`, `"mmHg"`, `"mg/dL"`, `"bpm"`, `"mm"`, `"vessels"`, `"flag"`, `"category"`).
3. **ReportLab Paragraph XML Escaping (`backend/app/services/export_service.py`):** Applied `html.escape(...)` to interpolated text in ReportLab `Paragraph(...)` blocks to prevent markup parsing issues if text contains XML-reserved characters.
4. **Shared `apiFetchBlob` with 401 Silent Refresh for PDF Export (`frontend/src/services/apiClient.ts`, `AssessmentResultsPage.tsx`):** Extracted shared `authorizedFetch` and exported `apiFetchBlob`, replacing raw `fetch` in `handleDownloadPdf` so expired 15-minute access JWTs silently refresh on PDF export too. Added explicit load/export `Alert` error states, fixed `useEffect` `[id]` dependencies to avoid duplicate `/shap` fetches, and keyed `CounterfactualSimulator` by `assessment.id`.
5. **Unreviewed Country Hotline Quick-Dial Removed (`frontend/src/features/directory/DirectoryPage.tsx`):** Replaced hardcoded clickable `tel:911` / `112` / `999` quick-dial CTA (`HOTLINES`) with a `DEC-002`-compliant advisory notice (*"Medical Emergency? Call Local EMS"*) matching `AppShell`.
6. **Clinician Portal Navigation & Revocation Feedback (`frontend/src/features/doctor/DoctorPortalPage.tsx`):** Added direct `"Review Assessment"` links on consented assessments (`/assessments/${item.id}`) and surfaced grant revocation errors cleanly instead of swallowing exceptions.
7. **Expanded M11–M14 Regression Tests (`test_inference_shap_cf_export.py`, `assessment-results.test.tsx`):** Verified missing-imager TreeSHAP additivity, counterfactual ceiling/unknown-field clamping, UCI biomarker unit responses (`trestbps`, `chol`, `thalach`, `age`), frontend counterfactual simulation UI, PDF 401 silent-refresh download, and load-error rendering.

---

## B. Changes Implemented

| File | Change | Purpose |
| :--- | :--- | :--- |
| [`backend/app/ml/shap_service.py`](./backend/app/ml/shap_service.py) | Passed `imputers=art.get("training_fold_imputers")` to `dto_to_feature_vector` | Aligns TreeSHAP imputation 1:1 with `InferenceService` |
| [`backend/app/services/assessment_service.py`](./backend/app/services/assessment_service.py) | Resolved unit labels from `FEATURE_DISPLAY_METADATA` instead of `"units"` | Preserves authentic clinical measurement units on `/shap` |
| [`backend/app/services/export_service.py`](./backend/app/services/export_service.py) | Applied `html.escape` to dynamic text inside ReportLab `Paragraph` | Prevents ReportLab XML parsing fragility |
| [`frontend/src/services/apiClient.ts`](./frontend/src/services/apiClient.ts) | Extracted `authorizedFetch` & added `apiFetchBlob` | Shares bearer auth, `X-HeartXAI-Country`, 401 silent refresh & RFC 7807 error parsing across JSON and PDF endpoints |
| [`frontend/src/features/assessment/AssessmentResultsPage.tsx`](./frontend/src/features/assessment/AssessmentResultsPage.tsx) | Used `apiFetchBlob`, surfaced load/export `Alert`s, fixed `[id]` effect deps, keyed simulator | Eliminates silent PDF/load failures and duplicate `/shap` fetches |
| [`frontend/src/features/directory/DirectoryPage.tsx`](./frontend/src/features/directory/DirectoryPage.tsx) | Replaced hardcoded `tel:911`/`112`/`999` quick-dial button with `DEC-002` local EMS banner | Enforces `DEC-002` restriction against unreviewed automated emergency guidance |
| [`frontend/src/features/doctor/DoctorPortalPage.tsx`](./frontend/src/features/doctor/DoctorPortalPage.tsx) | Surfaced revocation errors and added `"Review Assessment"` route link | Completes consented clinician review workflow and error feedback |
| [`backend/tests/test_inference_shap_cf_export.py`](./backend/tests/test_inference_shap_cf_export.py) | Added imputer-SHAP axiom, ceiling/unknown clamp & `/shap` unit assertions | Guards ML/XAI parity regressions |
| [`frontend/src/features/assessment/__tests__/assessment-results.test.tsx`](./frontend/src/features/assessment/__tests__/assessment-results.test.tsx) | Added counterfactual simulation, PDF 401 silent-refresh & error alert tests | Guards interactive assessment results & PDF export flows |

---

## C. Post-Edit Verification Results

All checks ran cleanly **after** the final edits (`exit 0`):

| Check | Command | Observed Outcome | Status |
| :--- | :--- | :--- | :--- |
| **Python Format & Lint** | `ruff format --check backend/ ml/ scripts/` & `ruff check backend/ ml/ scripts/` | `66 files already formatted`; `All checks passed!` | **PASSED** |
| **Python Strict Typing** | `cd backend && mypy --strict app/` | `Success: no issues found in 39 source files` | **PASSED** |
| **Bandit SAST** | `bandit -r backend/app -ll -ii` | `0 High`, `0 Medium`, `6 Low` across `3,485` LOC (`0 #nosec`) | **PASSED** |
| **Backend & ML Test Suite** | `pytest -c backend/pyproject.toml backend/tests/ ml/tests/ -v` | **`53 passed in 15.08s`**, `0` failed, `0` skipped *(SQLite + `InMemoryTokenStore` local scope)* | **PASSED** *(Local Scope)* |
| **Frontend Type Check** | `cd frontend && npm run typecheck` | Passed (`0` errors) | **PASSED** |
| **Frontend ESLint (`a11y`)** | `cd frontend && npm run lint` | Passed (`0` warnings) | **PASSED** |
| **Dedicated Route A11y** | `cd frontend && npm run test:a11y` | **`1 passed (1)` file / `7 passed (7)` tests** | **PASSED** |
| **Full Frontend Suite** | `cd frontend && npm test` | **`5 passed (5)` files / `29 passed (29)` tests** in `5.27s` (`0` failed, `0` `act(...)` warnings) | **PASSED** |
| **Frontend Production Build** | `cd frontend && npm run build` | `1773 modules transformed`; built in `4.52s` (`dist/assets/index-Dp1N86SI.js 427.62 kB`) | **PASSED** |

---

## D. Phase 17 Completion Decision

**Decision: `COMPLETED`** *(Intake, ML Inference, TreeSHAP, Counterfactuals, Directory, 72h Consent & PDF Export Hardening across `M08–M16`)*
