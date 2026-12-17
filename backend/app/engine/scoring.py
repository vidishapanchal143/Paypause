from ..schemas import Finding


def overall_level(
    findings: list[Finding],
    mismatch: str,
    entities_exist: bool,
    offer_or_payment_context: bool = True,
) -> str:
    critical = any(finding.severity == "critical" for finding in findings)
    payment_request = any(finding.id in {"R08", "R09"} for finding in findings)
    return_claim = any(finding.id in {"R01", "R02"} for finding in findings)
    if critical or (return_claim and payment_request) or mismatch == "MISMATCH" or any(
        finding.id in {"R10", "R11"} for finding in findings
    ):
        return "HIGH-RISK INDICATORS FOUND"
    if (
        any(finding.severity == "warning" for finding in findings)
        or (entities_exist and offer_or_payment_context)
        or (offer_or_payment_context and any(
            finding.id in {"R08", "R09", "R10", "R11", "R12"}
            for finding in findings
        ))
    ):
        return "VERIFICATION REQUIRED"
    return "NO OBVIOUS INDICATORS FOUND"


def points_breakdown(findings: list[Finding]) -> list[dict[str, object]]:
    return [
        {
            "rule": finding.id,
            "points": 3 if finding.severity == "critical" else 1,
            "severity": finding.severity,
        }
        for finding in findings
    ]
