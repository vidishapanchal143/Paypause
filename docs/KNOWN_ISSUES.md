# Known issues and blocked checks

## Repository copy of the specification

`docs/BUILD_SPEC.md` contains the full sections 0–15 specification. It was restored verbatim from the supplied attachment and section 6.6 was subsequently amended to remove UNKNOWN-only overall-level escalation.

## Clean-clone verification and container status

The committed local `main` snapshot was cloned with `git clone` into `C:\Users\VIDISHA\Desktop\PayPause_clean2`. `scripts/verify.ps1` completed with exit code 0 and all 15 gates passed. The temporary clone was deleted after the run. The generated evaluation report stayed in that temporary clone; the repository's `reports/eval.json` was not changed.

The backend Dockerfile copies `ml/pattern_model.joblib` and `ml/hybrid_threshold.json` from the repository-root build context. Compose and Render use that context. A local image build could not be run because the Docker daemon is unavailable:

```text
docker version --format '{{.Server.Version}}'
failed to connect to the docker API at npipe:////./pipe/docker_engine; check if the path is correct and if the daemon is running: open //./pipe/docker_engine: The system cannot find the file specified.
```

No Docker-served browser, `/api/health`, or `/api/analyze` result is claimed. The Playwright API scenario ran against the local FastAPI server separately; see [AUDIT.md](./AUDIT.md). The GitHub CLI is not installed, so `gh run list --limit 5` was skipped.

## Remaining local and human checks

- The GitHub Actions workflow was not run on GitHub. Its CI job definitions are in `.github/workflows/ci.yml`.
- No native Hindi reviewer has checked all Hindi pages, result labels, samples, and help messages.
- A human must check all five official links and their displayed guidance, including the SEBI investor and intermediary pages, SEBI SCORES, the National Cyber Crime Reporting Portal and helpline 1930, and Sanchar Saathi Chakshu.
- A human must review the `known_brands.json` entries, the non-exhaustive UPI patterns, and the If you lost money guidance for accuracy and unintended endorsement.
- Deployment privacy and security checks remain: confirm proxy/hosting/observability logs omit message bodies, and review production CORS, HTTPS, CSP, security headers, rate limits, and secrets.
- `axe-core` uses MPL-2.0, outside the stated license allow-list. The transitive license inventory still needs review; see [THIRD_PARTY.md](../THIRD_PARTY.md).

## Latest measured validation

These are local workspace results, not a GitHub Actions result. No blind-test CSV was opened or evaluated; the regular evaluator now refuses blind evaluation, and only a human-run `scripts/blind_eval.py` reads that input. Its unit test uses a two-row temporary CSV only.

```text
backend\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing -q
191 passed, 1 warning in 30.58s
app\engine\ml.py          36      4   89%
TOTAL                       402     20   95%
```

```text
npm run test:coverage
Test Files  2 passed (2)
Tests       20 passed (20)
Statements   : 80.87% ( 203/251 )
Branches     : 65.39% ( 172/263 )
Functions    : 78.44% ( 91/116 )
Lines        : 82.56% ( 161/195 )
```

```text
npm run test:e2e -- --workers=1
8 passed (1.5m)
```

The Playwright screenshot test saved 14 synthetic-input PNGs in `docs/screenshots/`: each requested desktop image is 1920x1080 and each mobile image is 390x844.

```text
npm run build
✓ 2502 modules transformed.
✓ built in 35.77s
```

```text
npm run lint
> eslint src
```

```text
ruff check app tests scripts/evaluate.py scripts/blind_eval.py
All checks passed!
mypy app
Success: no issues found in 14 source files
```

```text
npm audit --include=dev
found 0 vulnerabilities
pip-audit -r backend\requirements.txt
No known vulnerabilities found
pip-audit --local
No known vulnerabilities found
```

```text
npm ls --omit=dev @axe-core/playwright axe-core
`-- (empty)
No axe-core references found in production dist bundle
```

Three sequential `npm run lighthouse` runs all passed server readiness. Scores were:

| Run | Performance | Accessibility | Best practices | SEO | FCP/LCP | TBT | CLS |
|---|---:|---:|---:|---:|---|---|---:|
| 1 | 88 | 100 | 100 | 100 | 0.9 s / 0.9 s | 470 ms | 0.001 |
| 2 | 93 | 100 | 100 | 100 | 0.9 s / 0.9 s | 330 ms | 0.001 |
| 3 | 91 | 100 | 100 | 100 | 0.9 s / 0.9 s | 380 ms | 0.001 |
| Median | 91 | 100 | 100 | 100 | 0.9 s / 0.9 s | 380 ms | 0.001 |

Run 1 printed a warning because performance was below the configured 0.90 assertion; LHCI exited successfully. Median performance met the threshold.

```text
docker compose config
name: paypause
backend PAYPAUSE_CORS_ORIGINS: http://localhost:5173,http://127.0.0.1:5173
backend PAYPAUSE_RATE_LIMIT: 60/minute
frontend VITE_API_URL: http://localhost:8000
```

```text
render.yaml: paypause-api
vercel.json: vite
```

```text
backend\.venv\Scripts\python.exe scripts\evaluate.py --skip-blind-test
```

The generated report records `run_date=2026-12-17T07:46:57.130988+00:00`, 900 synthetic records, 80 seen handwritten development records, 40 template groups, 5 GroupKFold splits, and threshold `0.3631715288326614`. `blind_test.status=skipped`; it was not inspected. See [eval.md](../reports/eval.md) for computed metrics.

```text
backend\.venv\Scripts\python.exe scripts\audit_spec.py
HUMAN TO VERIFY: SEBI investor guidance, SEBI intermediary search, SEBI Check, SEBI SCORES, National Cyber Crime Reporting Portal, Helpline 1930, Sanchar Saathi / Chakshu
```

`git diff --check` reported `git diff --check: clean`.

## Latest scoring and hybrid-threshold validation

Before the scoring fix:

```text
DATASET synthetic benign_count 440
OPERATING_POINT_B_FALSE_POSITIVES 440
LEVEL_COUNTS {'VERIFICATION REQUIRED': 440}
FINDING_COMBINATION_COUNTS {'-': 418, 'R07': 22}

DATASET handwritten benign_count 42
OPERATING_POINT_B_FALSE_POSITIVES 42
LEVEL_COUNTS {'VERIFICATION REQUIRED': 40, 'HIGH-RISK INDICATORS FOUND': 2}
FINDING_COMBINATION_COUNTS {'-': 40, 'R01': 2}
```

After the scoring and lexicon negation fixes:

```text
DATASET synthetic benign_count 440
OPERATING_POINT_B_FALSE_POSITIVES 0
DATASET handwritten benign_count 42
OPERATING_POINT_B_FALSE_POSITIVES 0
```

The hybrid threshold is `0.3631715288326614`, selected from synthetic grouped OOF probabilities. The hand-written set was not used to select it. No blind-test data was accessed.
