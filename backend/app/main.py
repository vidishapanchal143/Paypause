import logging
import json
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from starlette.middleware.base import BaseHTTPMiddleware

from .schemas import AnalyzeRequest
from .engine.rules import TITLES, analyze


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("paypause")
app = FastAPI(title="PayPause API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_methods=["POST", "GET"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def security_headers(request: Request, call_next):
    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["Referrer-Policy"] = "no-referrer"
    response.headers["Content-Security-Policy"] = "default-src 'self'; frame-ancestors 'none'"
    return response


@app.post("/api/analyze")
async def analyze_message(payload: AnalyzeRequest):
    logger.info("analysis requested; request body omitted")
    return analyze(payload)


@app.get("/api/health")
async def health():
    return {"status": "ok"}


@app.get("/api/rules")
async def rules():
    critical_rules = {"R01", "R02", "R14", "R17"}
    identity_rules = {"R05", "R06"}
    platform_rules = {"R10", "R11", "R12", "R13", "R18"}
    payment_rules = {"R08", "R09", "R17"}
    return {
        "rules": [
            {
                "id": rule_id,
                "title": title,
                "severity": "critical" if rule_id in critical_rules else "warning",
                "chain_link": (
                    "identity" if rule_id in identity_rules
                    else "platform" if rule_id in platform_rules
                    else "payment" if rule_id in payment_rules
                    else "message"
                ),
                "status": "available",
            }
            for rule_id, title in TITLES.items()
        ]
    }


@app.get("/api/eval-report")
async def eval_report():
    report_path = Path(__file__).resolve().parents[2] / "reports" / "eval.json"
    if not report_path.is_file():
        return {
            "status": "empty",
            "message": "No evaluation report is present.",
        }
    with report_path.open(encoding="utf-8") as report_file:
        return json.load(report_file)
