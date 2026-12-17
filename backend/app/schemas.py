from typing import Literal

from pydantic import BaseModel, Field


class AnalyzeRequest(BaseModel):
    message: str = Field(min_length=1, max_length=5000)
    link: str | None = Field(default=None, max_length=2000)
    recipient_name: str | None = Field(default=None, max_length=300)
    payment_details: str | None = Field(default=None, max_length=1000)
    claimed_identity: str | None = Field(default=None, max_length=300)


class Entity(BaseModel):
    value: str
    type: str
    start: int
    end: int
    confidence_note: str


class Evidence(BaseModel):
    start: int
    end: int


class Finding(BaseModel):
    id: str
    severity: Literal["info", "warning", "critical"]
    chain_link: Literal["message", "identity", "platform", "payment"]
    title: str
    explanation_en: str
    explanation_hi: str
    evidence: list[Evidence]
    what_to_check: str


class ChainItem(BaseModel):
    status: Literal["WARNING SIGNS", "USER-CHECK NEEDED", "UNKNOWN", "MISMATCH"]
    findings: list[str]


class AnalyzeResponse(BaseModel):
    language: str
    entities: list[Entity]
    findings: list[Finding]
    chain: dict[str, ChainItem]
    overall_level: Literal[
        "HIGH-RISK INDICATORS FOUND",
        "VERIFICATION REQUIRED",
        "NO OBVIOUS INDICATORS FOUND",
    ]
    points_breakdown: list[dict[str, object]] = Field(default_factory=list)
    official_checks: list[dict[str, str]]
    disclaimers: list[str]
    engine_version: str
    ml_signal: str
