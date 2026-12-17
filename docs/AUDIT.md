# PayPause specification audit

## Scope

This audit is against the full specification restored in [BUILD_SPEC.md](./BUILD_SPEC.md). Status is strict: **Done** requires a test or running feature, **Partial** has usable implementation but missing acceptance coverage, and **Missing** has no sufficient implementation or proof.

| Spec section | Status | Proving file or test | What remains |
|---|---|---|---|
| 0. Role and mission | Partial | [App.tsx](../frontend/src/App.tsx), [rules.py](../backend/app/engine/rules.py), [main.py](../backend/app/main.py) | Demo-ready verification remains incomplete for Docker and clean-clone gates. |
| 1. Non-negotiable rules | Partial | [test_phase5_quality.py](../backend/tests/test_phase5_quality.py), [scripts/audit_spec.py](../scripts/audit_spec.py), [SECURITY.md](../SECURITY.md) | Deployment infrastructure logging and native/Human checks remain open. |
| 2. Technology stack | Partial | [requirements.txt](../backend/requirements.txt), [package.json](../frontend/package.json) | @fontsource and @axe-core/playwright are not yet explicit dependencies. |
| 3. Repository structure | Partial | Existing backend, frontend, data, docs, scripts and CI directories | `backend/app/api/`, `upi_handles.json`, `data/real/README.md`, `docs/PROGRESS.md`, `LICENSE`, `scripts/verify.ps1`, and several structure targets are missing or need verification. |
| 4. Four-link chain | Done | [chain.py](../backend/app/engine/chain.py), [test_phase5_quality.py](../backend/tests/test_phase5_quality.py), [paypause.spec.ts](../frontend/e2e/paypause.spec.ts) | None. |
| 5. Input | Done | [App.tsx](../frontend/src/App.tsx), [AnalyzeRequest schema](../backend/app/schemas.py), sample menu tests and E2E flow | None. |
| 6. Engine | Partial | [normalize.py](../backend/app/engine/normalize.py), [extract.py](../backend/app/engine/extract.py), [rules.py](../backend/app/engine/rules.py), [lexicon.py](../backend/app/engine/lexicon.py), [scoring.py](../backend/app/engine/scoring.py), [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) | Need exact consistency-threshold config/test, complete data files, and remaining UI entities/points-breakdown proof. |
| 7. API | Done | [main.py](../backend/app/main.py), API contract/security tests | Production proxy and deployment configuration require human verification. |
| 8. Official-check guidance | Partial | [official_links.json](../backend/app/data/official_links.json), [VERIFY_BEFORE_DEPLOY.md](./VERIFY_BEFORE_DEPLOY.md) | Add SEBI Check and 1930/Chakshu guidance files and complete human verification. |
| 9. Design system | Partial | [theme.css](../frontend/src/theme.css), [styles.css](../frontend/src/styles.css), [App.tsx](../frontend/src/App.tsx), [App.test.tsx](../frontend/src/App.test.tsx), [paypause.spec.ts](../frontend/e2e/paypause.spec.ts) | Missing mobile hamburger proof, font packages, self-hosted fonts, full visual screenshots at 360/768/1280, and both-theme axe/overflow checks. |
| 10. Data, training and evaluation | Done | [generate_synthetic.py](../scripts/generate_synthetic.py), [train.py](../ml/train.py), [evaluate.py](../scripts/evaluate.py), [eval.json](../reports/eval.json) | Blind test remains absent by design; real-world performance remains unsupported. |
| 11. Testing and quality | Partial | 179 backend tests at 95% coverage, 16 Vitest tests at 57.26% statements/61.49% lines, six Playwright tests, 30 both-theme/three-size visual axe checks, Lighthouse 91/100/100/100, mutation sanity, ruff/mypy/eslint/tsc, audits and evaluation. | GitHub Actions was not run remotely. |
| 12. Definition of done | Partial | [README.md](../README.md), [SECURITY.md](../SECURITY.md), [THIRD_PARTY.md](../THIRD_PARTY.md), Docker files, Makefile verify and scripts/verify.ps1 | Clean clone and Docker Compose remain blocked by the placeholder remote and unavailable Docker Linux engine. |
| 13. Phases | Partial | Existing foundation and validation evidence | Package-by-package verification and clean Docker delivery remain outstanding. |
| 14. Final self-audit | Partial | [KNOWN_ISSUES.md](./KNOWN_ISSUES.md), [EVALUATION.md](./EVALUATION.md), [ERROR_ANALYSIS.md](./ERROR_ANALYSIS.md) | Final report must include real metrics and human-verification items after all packages. |
| 15. Addendum | Partial | Existing 15.2–15.4 and 15.6–15.8 implementation evidence | 15.5 before/after refinement, 15.9 known issue, 15.10 Docker/clean-clone verification, and audit deviations need final closure. |

## 15.2-15.8 acceptance inventory

| Requirement | Status | Evidence | Remaining |
|---|---|---|---|
| 15.2 Two operating points | Done | [evaluate.py](../scripts/evaluate.py), [eval.json](../reports/eval.json) | None. |
| 15.3 40+ template groups | Done | 900 synthetic records and 40 groups; generated report fields | None. |
| 15.4 Seen dev and blind-test protocol | Done | [EVALUATION.md](./EVALUATION.md), evaluator blind-test branch | Directory is absent; aggregate-only behavior activates if a human adds it. |
| 15.5 Error analysis and lexicon improvement | Partial | [ERROR_ANALYSIS.md](./ERROR_ANALYSIS.md), [lexicons](../backend/app/data/lexicons/) | Before/after must be remeasured from the final rule set. |
| 15.6 Security test coverage | Done | Security tests in [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) | None for implemented controls. |
| 15.7 Frontend section 9 structure/libraries | Partial | Tailwind, Radix switch, Motion, Recharts, react-i18next | Font packages and @axe-core/playwright, full visual QA, and mobile menu need closure. |
| 15.8 Real coverage | Done | Latest pytest-cov and Vitest coverage output | Maintain in CI and final report. |

## Deviation and implementation gaps

- Font packages @fontsource/Inter and @fontsource/Montserrat are not configured.
- Browser axe is currently provided by direct axe-core setup, not the spec-required `@axe-core/playwright`.
- The repository lacks `data/real/README.md`, `scripts/verify.ps1`, `Makefile verify`, `docs/PROGRESS.md`, and `backend/app/api/`.
- The official-link data does not yet include every addendum guidance entry and needs human verification.
- Visual QA is not yet split by 360/768/1280, dark/light, with console, overflow and overlap assertions.
- Docker and clean-clone verification are environment-blocked.
