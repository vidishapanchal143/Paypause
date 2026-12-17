# Repository instructions

- Treat PayPause as a screening aid; do not make it an automated decision-maker.
- Do not add prohibited verdict wording to API responses, interface text, translations, or documentation.
- Do not persist or log message bodies, and do not send user content to analytics or external services.
- Train and tune only on `data/synthetic/`. The handwritten corpus is a seen development set; do not describe it as an independent test set.
- Never inspect, print, or tune against files under `data/blind_test/`. The regular evaluator must not inspect this path; only a human explicitly running `scripts/blind_eval.py` may read its CSVs. Default blind reports must contain aggregates only.
- Keep external URLs and organization-specific details visibly awaiting human review.
- Preserve the existing API schemas and user-facing behavior unless the task explicitly changes them.
- Run backend tests from `backend/`; run frontend tests from `frontend/`. Do not claim a gate without its real command output.
