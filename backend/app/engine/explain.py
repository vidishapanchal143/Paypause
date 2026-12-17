from typing import Literal, cast

from ..schemas import Evidence, Finding


def build_finding(
    rule_id: str,
    title: str,
    severity: str,
    chain_link: str,
    start: int,
    end: int,
) -> Finding:
    severity_literal = cast(Literal["info", "warning", "critical"], severity)
    chain_literal = cast(Literal["message", "identity", "platform", "payment"], chain_link)
    return Finding(
        id=rule_id,
        severity=severity_literal,
        chain_link=chain_literal,
        title=title,
        explanation_en=f"{title}. This is a warning sign, not a live check result.",
        explanation_hi=f"{title} ke sanket. Yah live check nahi hai.",
        evidence=[Evidence(start=start, end=end)],
        what_to_check="Compare the offer with official sources and pause before transferring money.",
    )
