# PayPause

PayPause is a private, rule-based screening aid for investment-offer messages. It does not verify identities or registrations, block payments, or provide investment advice.

## Quick start

```bash
docker compose up --build
```

Open http://localhost:5173. The API is at http://localhost:8000.

## Development

```bash
make dev
make test
make eval
make build
```

## Privacy

Messages remain in the page session. The server does not persist messages or write request bodies to logs.

## Architecture

```mermaid
flowchart LR
  UI[React UI] -->|POST JSON| API[FastAPI]
  API --> Normalise
  API --> Extract
  Extract --> Rules
  Rules --> Chain
  Chain --> Result
```

## Evaluation

Run `python scripts/generate_synthetic.py` and `python scripts/evaluate.py`. Metrics are generated from reports/eval.json and must be accompanied by the synthetic/hand-written-data warning.

## Known verification items

Official URLs, domain lists, and external facts require human review. See docs/VERIFY_BEFORE_DEPLOY.md.
