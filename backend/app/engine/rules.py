import re
import json
import unicodedata
from pathlib import Path

from rapidfuzz.fuzz import partial_ratio, token_set_ratio

from .extract import extract_entities
from .language import detect_language


CRITICAL_RE = [
    (r"(?i)\b(?:100%\s*(?:profit|return)|guaranteed?\s+(?:[a-z]+\s*)?(?:profit|return|money)|assured?\s+(?:profit|return)|risk[- ]free|pakka munafa|double your money)\b", "R01"),
    (r"(?i)\b(?:\d+(?:\.\d+)?%\s*(?:daily|weekly|monthly)|double(?:\s+your)?\s+money|guaranteed?\s+returns?)\b", "R02"),
]
R14_REQUEST = re.compile(
    r"(?i)\b(?:send|share|provide|tell|enter|submit|type|give)\b.{0,24}\b(?:otp|pin|password|passcode|credentials?)\b"
    r"|\b(?:screen\s*sharing|share\s+(?:your\s+)?screen)\b"
    r"|(?:ओटीपी|पिन|पासवर्ड).{0,18}(?:भेजें|बताएं|साझा करें|दर्ज करें)"
)
WARNING_RE = [
    (r"(?i)\b(abhi\s+join|limited\s+(?:seats?|time)|today\s+only|jaldi karo|hurry|only\s+\d+\s+seats?)\b", "R03"),
    (r"(?i)\b(?:join|enter|invite(?:d)? to|closed)\b.{0,40}\b(?:whatsapp|telegram|vip|premium)\b.{0,30}\b(?:group|channel)?\b|\b(?:whatsapp|telegram)\s+(?:vip|premium|private)\s+(?:group|channel)\b", "R04"),
    (r"(?i)\b(investment\s+adviser|research\s+analyst|stock\s+broker)\b", "R05"),
    (r"(?i)\b(insider|sure\s*shot|operator tip|profit screenshot)\b", "R07"),
    (r"(?i)\b(qr|upi|third[- ]party|individual account|send (?:money|funds|payment)|transfer to)\b", "R08"),
    (r"(?i)\b(registration fee|refundable deposit|tax|withdrawal (?:fee|unlock)|unlock fee|release fee)\b", "R09"),
    (r"(?i)\b(anydesk|teamviewer|apk|download.{0,30}app|install.{0,30}app|remote access)\b", "R10"),
    (r"(?i)\b(?:sebi|nse|bse|npci|cybercrime)[-a-z0-9]*\.(?:com|net|org|xyz)\b", "R11"),
    (r"(?i)\b(bit\.ly|tinyurl|t\.co|wa\.me|goo\.gl|cutt\.ly)\b|https?://(?:\d{1,3}\.){3}\d{1,3}\b|(?:^|[\s/])xn--[a-z0-9-]+", "R12"),
    (r"(?i)\b(secret|keep this.*private|do not tell|add (?:friends?|relatives?))\b", "R15"),
    (r"(?i)\b(withdrawal (?:is )?blocked|cannot withdraw|profit.*app.*(?:no|can't|cannot) withdraw)\b", "R16"),
]
KNOWN_BRANDS_PATH = Path(__file__).resolve().parents[1] / "data" / "known_brands.json"
ENABLED_RULES = {f"R{index:02d}" for index in range(1, 19)}


TITLES = {
    "R01": "Guaranteed or risk-free return language",
    "R02": "Unrealistic return claim",
    "R03": "Urgency or pressure",
    "R04": "Invitation to a closed group or premium channel",
    "R05": "Claimed adviser or broker status",
    "R06": "SEBI number needs format and official checks",
    "R07": "Tip, insider, or profit-claim language",
    "R08": "Payment to an individual or third-party route",
    "R09": "Extra or unlock fees",
    "R10": "External app/APK or remote-access request",
    "R11": "Possible lookalike official domain",
    "R12": "Shortened, IP-like, or suspicious link",
    "R13": "Possible brand impersonation",
    "R14": "Sensitive credential or screen-sharing request",
    "R15": "Secretiveness or recruitment pressure",
    "R16": "Blocked-withdrawal pattern",
    "R17": "Claimed identity and recipient mismatch",
    "R18": "Mixed-script or homoglyph trickery",
}


def analyze(request):
    from ..schemas import Finding, Evidence

    text_parts = [request.message]
    for field in ("link", "recipient_name", "payment_details", "claimed_identity"):
        value = getattr(request, field, None)
        if value:
            text_parts.append(value)
    text = " ".join(text_parts)
    entities = extract_entities(text)
    findings = []

    def add(rule_id, pattern, severity, chain_link, text_span=None):
        if rule_id not in ENABLED_RULES:
            return
        match = re.search(pattern, text if text_span is None else text_span)
        if not match:
            return
        evidence = [] if not match else [Evidence(start=match.start(), end=match.end())]
        finding = Finding(
            id=rule_id,
            severity=severity,
            chain_link=chain_link,
            title=TITLES[rule_id],
            explanation_en=f"{TITLES[rule_id]}. This is a warning sign, not a live verification result.",
            explanation_hi=f"{TITLES[rule_id]} ke sanket. Yah live verification nahi hai.",
            evidence=evidence,
            what_to_check="Compare the offer with official sources and pause before transferring money.",
        )
        if not any(item.id == rule_id for item in findings):
            findings.append(finding)

    for pattern, rule_id in CRITICAL_RE:
        add(rule_id, pattern, "critical", "message")
    credential_match = R14_REQUEST.search(text)
    if credential_match:
        preceding = text[max(0, credential_match.start() - 24):credential_match.start()]
        if not re.search(r"(?i)\b(?:never|don't|do not|avoid|नहीं|मत)\b", preceding):
            add("R14", R14_REQUEST.pattern, "critical", "message")
    for pattern, rule_id in WARNING_RE:
        chain = "platform" if rule_id in {"R10", "R11", "R12", "R13"} else "payment" if rule_id in {"R08", "R09"} else "message"
        add(rule_id, pattern, "warning", chain)

    sebi = [entity for entity in entities if entity.type == "sebi_number"]
    if sebi:
        add("R06", r"\bIN[A-Z]\d{9}\b", "warning", "identity")
    elif re.search(r"(?i)\bsebi[- ](?:registered|registration|regulated)\b", text):
        add("R05", r"(?i)\bsebi[- ](?:registered|registration|regulated)\b", "warning", "identity")

    brand_config = json.loads(KNOWN_BRANDS_PATH.read_text(encoding="utf-8"))
    lowered_text = text.casefold()
    for brand in brand_config.get("brands", []):
        brand_name = str(brand.get("name", "")).casefold()
        if not brand_name or brand_name not in lowered_text:
            continue
        official_domains = [str(domain).casefold() for domain in brand.get("domains", [])]
        found_domains = [
            entity.value.casefold()
            .removeprefix("https://")
            .removeprefix("http://")
            .split("/", 1)[0]
            for entity in entities if entity.type == "domain"
        ]
        if found_domains and not any(
            domain == approved or domain.endswith("." + approved)
            for domain in found_domains for approved in official_domains
        ):
            add("R13", "(?i)" + re.escape(brand_name), "warning", "platform")
            break

    mixed_script_match = None
    for word_match in re.finditer(r"\b[\w.-]+\b", text):
        scripts = {
            "cyrillic" if "CYRILLIC" in unicodedata.name(char, "") else "latin"
            for char in word_match.group()
            if char.isalpha() and (
                "LATIN" in unicodedata.name(char, "")
                or "CYRILLIC" in unicodedata.name(char, "")
            )
        }
        if len(scripts) > 1:
            mixed_script_match = word_match
            break
    if mixed_script_match:
        add("R18", re.escape(mixed_script_match.group()), "warning", "platform")

    mismatch = "UNKNOWN"
    claimed = (request.claimed_identity or "").strip()
    recipient = (request.recipient_name or "").strip()
    if claimed and recipient:
        legal_suffixes = r"\b(pvt|private|limited|ltd|llp|capital|securities|advisory|wealth|investments|research)\b"
        clean_claimed = re.sub(legal_suffixes, "", claimed.lower())
        clean_recipient = re.sub(legal_suffixes, "", recipient.lower())
        left = re.sub(r"[^\w\s]", "", clean_claimed).strip()
        right = re.sub(r"[^\w\s]", "", clean_recipient).strip()
        ratio = max(token_set_ratio(left, right), partial_ratio(left, right))
        if not left or not right:
            mismatch = "UNKNOWN"
        elif ratio >= 82:
            mismatch = "MATCH"
        else:
            mismatch = "MISMATCH"
            add("R17", r".+", "critical", "payment")

    from .ml import pattern_signal
    ml_signal, ml_flagged = pattern_signal(text)
    if ml_flagged:
        from ..schemas import Finding
        findings.append(
            Finding(
                id="ML-PATTERN",
                severity="warning",
                chain_link="message",
                title="Text resembles patterns in the synthetic training set",
                explanation_en="The text-pattern model raised a secondary signal; rule findings remain authoritative.",
                explanation_hi="Text-pattern model ne secondary signal diya; rule findings pramukh rahte hain.",
                evidence=[],
                what_to_check="Review the specific rule findings and official checks; this signal is not a decision.",
            )
        )

    critical = any(item.severity == "critical" for item in findings)
    warnings = any(item.severity == "warning" for item in findings)
    payment_request = any(item.id in {"R08", "R09"} for item in findings)
    entities_exist = bool(entities or request.link or request.payment_details)

    if critical or (
        any(item.id in {"R01", "R02"} for item in findings) and payment_request
    ) or mismatch == "MISMATCH" or any(item.id in {"R10", "R11"} for item in findings):
        overall = "HIGH-RISK INDICATORS FOUND"
    elif warnings or entities_exist or mismatch == "UNKNOWN":
        overall = "VERIFICATION REQUIRED"
    else:
        overall = "NO OBVIOUS INDICATORS FOUND"

    chain = {
        "message": {"status": "WARNING SIGNS" if any(f.chain_link == "message" for f in findings) else "USER-CHECK NEEDED", "findings": [f.id for f in findings if f.chain_link == "message"]},
        "identity": {"status": "USER-CHECK NEEDED" if sebi or claimed else "UNKNOWN", "findings": [f.id for f in findings if f.chain_link == "identity"]},
        "platform": {"status": "WARNING SIGNS" if any(f.chain_link == "platform" for f in findings) else ("USER-CHECK NEEDED" if request.link else "UNKNOWN"), "findings": [f.id for f in findings if f.chain_link == "platform"]},
        "payment": {"status": "MISMATCH" if mismatch == "MISMATCH" else ("USER-CHECK NEEDED" if request.recipient_name or request.payment_details else "UNKNOWN"), "findings": [f.id for f in findings if f.chain_link == "payment"]},
    }

    points = [{"rule": item.id, "points": 3 if item.severity == "critical" else 1, "severity": item.severity} for item in findings]
    return {
        "language": detect_language(text),
        "entities": entities,
        "findings": findings,
        "chain": chain,
        "overall_level": overall,
        "points_breakdown": points,
        "official_checks": [
            {"title": "SEBI intermediary search", "url": "https://www.sebi.gov.in/sebiweb/other/OtherAction.do?doRecognisedFpi=yes&intmId=13"},
            {"title": "National Cyber Crime Reporting Portal", "url": "https://cybercrime.gov.in/"},
        ],
        "disclaimers": [
            "PayPause is a screening aid, not investment advice.",
            "This is not a safety verdict. Absence of warning signs does not establish the offer status.",
        ],
        "engine_version": "1.0.0",
        "ml_signal": ml_signal,
    }
