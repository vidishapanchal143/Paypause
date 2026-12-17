# Known issues and blocked checks

## Repository copy of the specification

The read-only `docs/BUILD_SPEC.md` remains a two-line pointer. The full specification was supplied as a conversation attachment and the audit is based on that brief; the source text is not available in the checkout for independent or CI review.

```text
# Build specification

This document mirrors the approved PayPause implementation brief.
```

## Clean-clone check is blocked

The configured origin is a placeholder. The requested clone command returned:

```text
Clone source: https://github.com/APNA_USERNAME/paypause.git
Cloning into 'C:\Users\VIDISHA\AppData\Local\Temp\paypause-clean-verification-aa72865'...
remote: Repository not found.
fatal: repository 'https://github.com/APNA_USERNAME/paypause.git/' not found
```

The Compose check therefore could not be run from a clean clone. The requested command was attempted in the current workspace, but the Docker Desktop Linux daemon is unavailable:

```text
docker compose up --build
failed to connect to the docker API at npipe:////./pipe/dockerDesktopLinuxEngine; check if the path is correct and if the daemon is running: open //./pipe/dockerDesktopLinuxEngine: The system cannot find the file specified.
```

No Docker-served browser, `/api/health`, or `/api/analyze` result is claimed. The Playwright API scenario ran against the local FastAPI server separately; see [AUDIT.md](./AUDIT.md).

## Remaining local and human checks

- The GitHub Actions workflow was not run on GitHub. Its CI job definitions are in `.github/workflows/ci.yml`.
- No native Hindi reviewer has checked all Hindi pages, result labels, samples, and help messages.
- A human must check all five official links and their displayed guidance, including the SEBI investor and intermediary pages, SEBI SCORES, the National Cyber Crime Reporting Portal and helpline 1930, and Sanchar Saathi Chakshu.
- A human must review the `known_brands.json` entries, the non-exhaustive UPI patterns, and the If you lost money guidance for accuracy and unintended endorsement.
- Deployment privacy and security checks remain: confirm proxy/hosting/observability logs omit message bodies, and review production CORS, HTTPS, CSP, security headers, rate limits, and secrets.
- `axe-core` uses MPL-2.0, outside the stated license allow-list. The transitive license inventory still needs review; see [THIRD_PARTY.md](../THIRD_PARTY.md).
- `pip-audit -r backend/requirements.txt` could not resolve pinned `mypy==1.15.0` in the temporary resolver environment. `pip-audit --local` was run against the existing backend virtual environment and reported `No known vulnerabilities found`.

## Latest measured validation

The following are local workspace runs, not a GitHub Actions result:

```text
backend\.venv\Scripts\python.exe -m pytest -q
178 passed, 37 warnings in 14.60s
```

```text
backend\.venv\Scripts\python.exe -m pytest --cov=app --cov-report=term-missing -q
178 passed, 37 warnings in 35.72s
TOTAL                       355     17   95%
```

```text
npm run test:coverage
Test Files  2 passed (2)
Tests       16 passed (16)
Statements   : 57.87% ( 125/216 )
Branches     : 49.54% ( 109/220 )
Functions    : 58.76% ( 57/97 )
Lines        : 63.42% ( 111/175 )
```

```text
npm run test:e2e
5 passed (30.4s)
```

```text
npm run lighthouse
Healthcheck passed!
Running Lighthouse 1 time(s) on http://127.0.0.1:4173
Done running Lighthouse!
Done running autorun.
```

The generated Lighthouse report measured performance 96, accessibility 100, best practices 100, and SEO 100. The report measured total blocking time at 229 ms; there was no server-readiness timeout.

```text
backend\.venv\Scripts\pip-audit.exe -r requirements.txt
No known vulnerabilities found

npm audit --include=dev
found 0 vulnerabilities

python scripts\audit_spec.py
Forbidden-word audit exit code: 0
```
