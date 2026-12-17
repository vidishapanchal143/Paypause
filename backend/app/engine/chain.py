from ..schemas import AnalyzeRequest, Finding


def build_chain(
    findings: list[Finding],
    sebi_number_present: bool,
    claimed_identity: str | None,
    request: AnalyzeRequest,
    mismatch: str,
) -> dict[str, dict[str, object]]:
    return {
        "message": {
            "status": "WARNING SIGNS"
            if any(finding.chain_link == "message" for finding in findings)
            else "USER-CHECK NEEDED",
            "findings": [finding.id for finding in findings if finding.chain_link == "message"],
        },
        "identity": {
            "status": "USER-CHECK NEEDED"
            if sebi_number_present or claimed_identity
            else "UNKNOWN",
            "findings": [finding.id for finding in findings if finding.chain_link == "identity"],
        },
        "platform": {
            "status": "WARNING SIGNS"
            if any(finding.chain_link == "platform" for finding in findings)
            else "USER-CHECK NEEDED" if request.link else "UNKNOWN",
            "findings": [finding.id for finding in findings if finding.chain_link == "platform"],
        },
        "payment": {
            "status": "MISMATCH"
            if mismatch == "MISMATCH"
            else "USER-CHECK NEEDED"
            if request.recipient_name or request.payment_details
            else "UNKNOWN",
            "findings": [finding.id for finding in findings if finding.chain_link == "payment"],
        },
    }
