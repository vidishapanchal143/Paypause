# PayPause specification audit

## Scope

This audit is against the full specification restored in [BUILD_SPEC.md](./BUILD_SPEC.md). Status is strict: **Done** requires a test or running feature, **Partial** has usable implementation but missing acceptance coverage, and **Missing** has no sufficient implementation or proof.

| Spec section | Status | Proving file or test | What remains |
|---|---|---|---|
| 0. Role and mission | Partial | [App.tsx](../frontend/src/App.tsx), [rules.py](../backend/app/engine/rules.py), [main.py](../backend/app/main.py) | Demo-ready verification remains incomplete for Docker and clean-clone gates. |
| 1. Non-negotiable rules | Partial | [test_phase5_quality.py](../backend/tests/test_phase5_quality.py), [scripts/audit_spec.py](../scripts/audit_spec.py), [SECURITY.md](../SECURITY.md) | Deployment infrastructure logging and native/Human checks remain open. |
| 2. Technology stack | Partial | [requirements.txt](../backend/requirements.txt), [package.json](../frontend/package.json), [frontend Dockerfile](../frontend/Dockerfile) | Deployment itself remains unverified against hosted providers. |
| 3. Repository structure | Partial | [BUILD_SPEC.md](./BUILD_SPEC.md), [main.py](../backend/app/main.py), [verify.ps1](../scripts/verify.ps1), [LICENSE](../LICENSE) | The named structure paths checked in this pass exist; no automated structure assertion covers the full required tree. |
| 4. Four-link chain | Done | [chain.py](../backend/app/engine/chain.py), [test_phase5_quality.py](../backend/tests/test_phase5_quality.py), [paypause.spec.ts](../frontend/e2e/paypause.spec.ts) | None. |
| 5. Input | Done | [App.tsx](../frontend/src/App.tsx), [AnalyzeRequest schema](../backend/app/schemas.py), sample menu tests and E2E flow | None. |
| 6. Engine | Partial | [normalize.py](../backend/app/engine/normalize.py), [extract.py](../backend/app/engine/extract.py), [rules.py](../backend/app/engine/rules.py), [lexicon.py](../backend/app/engine/lexicon.py), [scoring.py](../backend/app/engine/scoring.py), [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) | Implementation and tests cover lexicon counts, consistency outcomes, entities, scoring, and points breakdown; known-brand data and Hindi wording still require human review. |
| 7. API | Done | [main.py](../backend/app/main.py), API contract/security tests | Production proxy and deployment configuration require human verification. |
| 8. Official-check guidance | Partial | [official_links.json](../backend/app/data/official_links.json), [VERIFY_BEFORE_DEPLOY.md](./VERIFY_BEFORE_DEPLOY.md), [If you lost money page](../frontend/src/pages/LostMoneyPage.tsx) | All seven official-link entries and the guidance are present; each link and its current purpose still requires human verification. |
| 9. Design system | Partial | [theme.css](../frontend/src/theme.css), [styles.css](../frontend/src/styles.css), [App.tsx](../frontend/src/App.tsx), [App.test.tsx](../frontend/src/App.test.tsx), [paypause.spec.ts](../frontend/e2e/paypause.spec.ts), [screenshots](./screenshots/) | Native Hindi review and deployed-domain browser review remain human checks. |
| 10. Data, training and evaluation | Done | [generate_synthetic.py](../scripts/generate_synthetic.py), [train.py](../ml/train.py), [evaluate.py](../scripts/evaluate.py), [blind_eval.py](../scripts/blind_eval.py), [eval.json](../reports/eval.json) | Human blind CSVs were not accessed; real-world performance remains unsupported. |
| 11. Testing and quality | Partial | Clean-clone verify: 191 backend tests at 95% total coverage, with 89% coverage for `app/engine/ml.py`; 20 Vitest tests at 80.87% statements/82.56% lines; eight Playwright tests; Lighthouse gate passed; mutation sanity, ruff/mypy/eslint/tsc, audits and evaluation passed. | GitHub Actions was not run remotely; Docker image build could not run because the local Docker daemon is unavailable. |
| 12. Definition of done | Partial | [README.md](../README.md), [SECURITY.md](../SECURITY.md), [THIRD_PARTY.md](../THIRD_PARTY.md), [DEPLOY.md](./DEPLOY.md), [render.yaml](../render.yaml), [vercel.json](../vercel.json), Docker files | Clean clone and Docker Compose image run remain blocked by the placeholder remote and unavailable Docker Linux engine. |
| 13. Phases | Partial | Existing foundation and validation evidence | Package-by-package verification and clean Docker delivery remain outstanding. |
| 14. Final self-audit | Partial | [KNOWN_ISSUES.md](./KNOWN_ISSUES.md), [EVALUATION.md](./EVALUATION.md), [ERROR_ANALYSIS.md](./ERROR_ANALYSIS.md) | Final report must include real metrics and human-verification items after all packages. |
| 15. Addendum | Partial | [KNOWN_ISSUES.md](./KNOWN_ISSUES.md), [PROGRESS.md](./PROGRESS.md), [blind_eval.py](../scripts/blind_eval.py), and local run outputs | Hosted deployment and clean-clone/Docker run remain blocked; human and license reviews remain open. |

## 15.2-15.8 acceptance inventory

| Requirement | Status | Evidence | Remaining |
|---|---|---|---|
| 15.2 Two operating points | Done | [evaluate.py](../scripts/evaluate.py), [eval.json](../reports/eval.json) | None. |
| 15.3 40+ template groups | Done | 900 synthetic records and 40 groups; generated report fields | None. |
| 15.4 Seen dev and blind-test protocol | Done | [EVALUATION.md](./EVALUATION.md), [blind_eval.py](../scripts/blind_eval.py), temporary CSV test in [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) | Human blind data was not read; human may run the script if they choose. |
| 15.5 Error analysis and lexicon improvement | Done | [ERROR_ANALYSIS.md](./ERROR_ANALYSIS.md), [eval.md](../reports/eval.md), [lexicons](../backend/app/data/lexicons/) | Metrics are not real-world estimates; handwritten data is seen/tuned development data. |
| 15.6 Security test coverage | Done | Security tests in [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) | None for implemented controls. |
| 15.7 Frontend section 9 structure/libraries | Partial | Tailwind, Radix switch, Motion, Recharts, react-i18next, @fontsource, dev-only @axe-core/playwright, Playwright visual and axe tests | Native Hindi and deployed-domain checks remain human verification. |
| 15.8 Real coverage | Done | Latest pytest-cov and Vitest coverage output | Maintain in CI and final report. |

## Deviation and implementation gaps

- `@axe-core/playwright` and `axe-core` are development dependencies; the production dependency tree is empty for both and the generated production bundle has no axe references.
- The repository still has separate root-level convenience documents and a `docs/` documentation set; retain the current structure unless a future scoped audit requests a structural migration.
- All seven official-link entries are present but remain marked `HUMAN TO VERIFY`; see [VERIFY_BEFORE_DEPLOY.md](./VERIFY_BEFORE_DEPLOY.md).
- Automated visual QA covers dark/light at 360/768/1280 with console, horizontal-overflow, and axe checks; native Hindi and deployed-domain review remain manual.
- Docker and clean-clone verification are environment-blocked.
