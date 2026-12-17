# PayPause specification audit

## Scope and evidence

The checked-in [BUILD_SPEC.md](./BUILD_SPEC.md) currently contains only a one-sentence pointer; it does not preserve the numbered sections 1–14. This audit maps the detailed 1–14 brief supplied in the task to the repository as it exists at audit time. Keeping the full specification in the repository is needed for repeatable future audits.

“Done” is reserved for requirements proven by a test or a running feature. A file existing by itself is not proof.

| Spec section | Status | Evidence | What is missing |
|---|---|---|---|
| 1. Honesty, privacy, and safety rules | Partial | [test_phase5_quality.py](../backend/tests/test_phase5_quality.py) checks API responses, first-party UI/docs strings, request-body log omission, no disk writes, and the 5,000-character timing threshold; [audit_spec.py](../scripts/audit_spec.py) runs the repository wording scan. | The API uses an alternate disclaimer because the spec’s mandatory disclaimer conflicts with its global forbidden-word scan. No persistent database or analytics are present, but a full system-level privacy proof is not present. |
| 2. Technology stack and dependency constraints | Partial | Pinned dependencies in [requirements.txt](../backend/requirements.txt) and [package.json](../frontend/package.json); frontend build and production dependency audit were run. | Tailwind and shadcn/ui are not used; some declared libraries are unused. The last `npm install` reported 35 vulnerabilities across all dependencies, although `npm audit --omit=dev` reported zero. `axe-core` is MPL-2.0, outside the stated license allow-list; [THIRD_PARTY.md](../THIRD_PARTY.md) records this dev-tool exception for human disposition. A complete transitive license inventory has not been produced. |
| 3. Repository structure | Partial | Backend, frontend, scripts, data, docs, reports, Docker, Makefile, and CI files exist. | Several specified directories/modules are absent, including API subpackages, lexicon YAML files, translation resources, screenshots, and a complete BUILD_SPEC. |
| 4. Four-link chain | Partial | `/api/analyze` returns message, identity, platform, and payment chain objects; the API contract test checks an UNKNOWN payment state. | The visual chain is a basic set of cards, not the specified connected responsive chain; some status transitions and details are incomplete. |
| 5. User input and sample menu | Partial | The Check page in [App.tsx](../frontend/src/App.tsx) has the message, link, recipient name, payment details, claimed identity, clear action, and a working sample selector. | There are 3 samples, not 8; extracted identity is not auto-filled; the language and category coverage of the sample menu is incomplete. |
| 6. Analysis engine | Partial | [rules.py](../backend/app/engine/rules.py), [extract.py](../backend/app/engine/extract.py), [normalize.py](../backend/app/engine/normalize.py), and the parameterized positive/negative rule tests cover R01–R18 identifiers. | Rules and entity extraction are heuristic subsets; there are no per-rule bilingual YAML lexicons, source-to-normalized offset mapping is not reliable after rewrites, Gujarati support notice is absent, name thresholds are not configuration-driven, and several specified detection cases are missing. |
| 7. API and security | Partial | [main.py](../backend/app/main.py) serves analyze, health, rules, and evaluation endpoints; tests verify the response shape, input length validation, and omission of request bodies from logs. | Rate limiting is installed but not applied; CORS is not environment-configured; security headers, error handling, and deployment hardening are incomplete. |
| 8. Official-check guidance | Partial | [official_links.json](../backend/app/data/official_links.json) has 5 entries, each marked `HUMAN TO VERIFY`: SEBI investor guidance, SEBI intermediary search, SEBI SCORES, National Cyber Crime Reporting Portal, and Sanchar Saathi Chakshu. | Links have not been independently checked; the SEBI Check link and 1930 guidance are missing; the loss-reporting and official-check UI is incomplete. |
| 9. Design and accessibility | Partial | Dark/light theme, responsive CSS, keyboard focus styling, reduced third-party runtime requests, per-page axe checks, and Lighthouse CI are present. | No full contrast verification for both themes, no reduced-motion behavior test, no complete i18n, and the target visual design is only partially implemented. Lighthouse was run locally; its CI workflow has not been run. |
| 10. Data, training, and evaluation | Partial | [messages.jsonl](../data/handwritten_eval/messages.jsonl) contains 80 hand-written synthetic examples (42 benign, 38 scam; 28 English, 26 Hindi, 26 Hinglish) with entity-annotation fields. [train.py](../ml/train.py) uses word/character TF-IDF, balanced LogisticRegression, sigmoid calibration, synthetic-only input, and GroupKFold using `template_id`. [evaluate.py](../scripts/evaluate.py) writes metrics, confusion matrices, language/scam-type slices, entity extraction scores, and misclassified examples to the reports. | The group count is four shared template families; the handwritten corpus is small and only some rows have positive entity annotations. The Evaluation page does not display misclassified examples or charts. The metrics are synthetic-only and not a real-world performance estimate. |
| 11. Testing and quality | Partial | Latest local results: backend pytest 157 cases; Vitest 11 tests including axe checks on five pages; Playwright 1 journey test; lint, build, source wording audit, production dependency audit, and Lighthouse CI were run. | Coverage was not measured. Accessibility checks in jsdom omit color contrast; Lighthouse is the browser-level accessibility check. CI itself has not been run. |
| 12. Definition of done | Partial | Dockerfiles, Compose, Make targets, README, privacy docs, CI, backend/frontend builds, and API smoke checks exist. | Full end-to-end Docker validation, screenshots, deployment documentation, complete rule catalogue, accessible finished pages, and dependency/license closure are outstanding. |
| 13. Implementation phases | Partial | Phase 5 data/model/evaluation work is implemented and locally exercised; phase files and workflows are present. | Phases 1–4 remain incomplete, Phase 6 is not complete, and this workspace is not a Git repository, so per-phase PR evidence is unavailable. |
| 14. Final self-audit | Partial | This file records current status and measured local results; R01–R18 each have a positive and negative case in [test_phase5_quality.py](../backend/tests/test_phase5_quality.py). | No PR description exists; human verification and remaining limitations are not all closed. |

## Explicit inventory

- **Backend tests:** 157 collected cases in the latest local `pytest` run.
- **Rule IDs:** R01–R18 each have a tested positive and negative example. These are heuristic implementations, not exhaustive implementations of every catalogue condition.
- **Handwritten evaluation set:** present; 80 records, split across the three language labels and both classes. It is not loaded by the training code.
- **Template grouping:** GroupKFold is created from the synthetic rows’ `template_id`; the test verifies train/validation group disjointness.
- **Pages:** none is complete against the full specification. Check, How it works, Evaluation, Limits and Privacy, and If you lost money are present in partial form. Evaluation reads the API endpoint backed by `reports/eval.json` and has an empty state, tables, slices, and confusion-matrix values; it does not yet have the requested charts.
- **Official URLs awaiting human verification:** all five records in `backend/app/data/official_links.json`, as listed in section 8 above.

## Evaluation report

The generated [eval.json](../reports/eval.json) and [eval.md](../reports/eval.md) contain the current computed system comparison, per-language and per-category results, confusion matrices, entity scores, and misclassified examples. The report itself carries the required synthetic/hand-written-data warning. Metrics are intentionally not duplicated in this audit so they cannot become stale.

The handwritten set was not used for training, calibration, threshold selection, or rule tuning. Its results are a small synthetic exercise and must not be interpreted as expected real-world performance.

## Validation output

Commands were run locally against the current workspace:

```text
backend\.venv\Scripts\python.exe -m pytest -q
157 passed, 30 warnings
```

```text
npm test
Test Files  1 passed (1)
Tests       11 passed (11)
```

```text
npm run build
vite v6.1.0 building for production...
✓ 1927 modules transformed.
dist/index.html                   0.66 kB
dist/assets/index-BBCSBeQ5.css    4.92 kB
dist/assets/index-CClyhNGv.js   271.72 kB
✓ built in 9.13s
```

Playwright e2e: 1 passed. Frontend lint: passed. Forbidden-word audit: passed. `npm audit --omit=dev`: 0 vulnerabilities. Lighthouse CI command: passed; its generated report is in the ignored local `frontend/lhci_reports/` directory. Lighthouse logged a server-readiness timeout warning but proceeded to run the audit successfully. These local runs do not establish that the GitHub Actions workflow passes.
