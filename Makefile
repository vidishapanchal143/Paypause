.PHONY: dev test eval build verify

dev:
	docker compose up --build

test:
	cd backend && pytest -q
	cd frontend && npm test
	cd frontend && npm run test:e2e

eval:
	python scripts/generate_synthetic.py
	python ml/train.py
	python scripts/evaluate.py --skip-blind-test

build:
	docker compose build

verify:
	pwsh -NoProfile -File scripts/verify.ps1
