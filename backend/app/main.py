import logging
import json
import os
from pathlib import Path
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from slowapi import Limiter, _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from .engine import ml
from .schemas import AnalyzeRequest
from .engine.rules import TITLES, analyze


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("paypause")
REPORTS_DIR = Path(__file__).resolve().parents[2] / "reports"


def create_app(rate_limit: str | None = None) -> FastAPI:
    ml_loaded = ml._load_model() is not None
    if not ml_loaded:
        logger.warning(
            "Pattern model not found at %s; continuing with rules only.", ml.MODEL_PATH
        )
    origins = [
        origin.strip()
        for origin in os.getenv(
            "PAYPAUSE_CORS_ORIGINS",
            "http://localhost:5173,http://127.0.0.1:5173",
        ).split(",")
        if origin.strip()
    ]
    configured_limit: str = rate_limit or os.getenv("PAYPAUSE_RATE_LIMIT") or "60/minute"
    limiter = Limiter(key_func=get_remote_address)
    application = FastAPI(title="PayPause API", version="1.0.0")
    application.state.limiter = limiter
    application.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
    application.add_middleware(
        CORSMiddleware,
        allow_origins=origins,
        allow_methods=["POST", "GET", "OPTIONS"],
        allow_headers=["Content-Type"],
    )

    @application.middleware("http")
    async def security_headers(request: Request, call_next):
        response = await call_next(request)
        response.headers["X-Content-Type-Options"] = "nosniff"
        response.headers["Referrer-Policy"] = "no-referrer"
        response.headers["Content-Security-Policy"] = (
            "default-src 'self'; frame-ancestors 'none'"
        )
        return response

    @application.post("/api/analyze")
    @limiter.limit(configured_limit)
    async def analyze_message(request: Request, payload: AnalyzeRequest):
        logger.info("analysis requested; request body omitted")
        return analyze(payload)

    @application.get("/api/health")
    async def health():
        return {"status": "ok", "ml_loaded": ml_loaded}

    @application.get("/api/rules")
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

    @application.get("/api/eval-report")
    async def eval_report():
        report_path = REPORTS_DIR / "eval.json"
        if not report_path.is_file():
            report: dict[str, object] = {
                "status": "empty",
                "message": "No evaluation report is present.",
            }
        else:
            with report_path.open(encoding="utf-8") as report_file:
                report = json.load(report_file)
        blind_path = REPORTS_DIR / "blind.json"
        report["blind_report"] = None
        if blind_path.is_file():
            with blind_path.open(encoding="utf-8") as blind_file:
                report["blind_report"] = json.load(blind_file)
        return report

    return application


app = create_app()
