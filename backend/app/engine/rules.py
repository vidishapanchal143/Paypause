import re
import json
import unicodedata
from pathlib import Path

from rapidfuzz.fuzz import partial_ratio, token_set_ratio

from .extract import extract_entities
from .language import detect_language
from .chain import build_chain
from .explain import build_finding
from .lexicon import RULE_LEXICONS, find_lexicon_match
from .scoring import overall_level, points_breakdown


CRITICAL_RE = [
    (r"(?i)\b(?:100%\s*(?:profit|return)|guaranteed?\s+(?:[a-z]+\s*)?(?:profit|return|money)|assured?\s+(?:profit|return)|risk[- ]free|pakka munafa|double your money|(?:guaranteed|assured)\s+\d+(?:\.\d+)?%\s+(?:each|every|per)\s+(?:day|week|month)|(?:daily|weekly|monthly)\s+returns?\s+(?:are|is)\s+certain)\b", "R01"),
    (r"(?i)\b(?:\d+(?:\.\d+)?%\s*(?:daily|weekly|monthly)|double(?:\s+your)?\s+money|guaranteed?\s+returns?|\d+(?:\.\d+)?\s*percent\s+(?:every|each)\s+(?:day|week|month)|(?:दोगुना पैसा|पैसा दोगुना|money double|paisa double))\b", "R02"),
]
R14_REQUEST = re.compile(
    r"(?i)\b(?:send|share|provide|tell|enter|submit|type|give)\b.{0,24}\b(?:otp|pin|password|passcode|credentials?)\b"
    r"|\basks?\s+(?:me\s+)?for\b.{0,24}\b(?:otp|pin|password|passcode|credentials?)\b"
    r"|\b(?:otp|pin|password|passcode)\b.{0,24}\b(?:enter|fill|type|submit)\b"
    r"|\b(?:screen\s*sharing|share\s+(?:your\s+)?screen)\b"
    r"|(?:otp|pin|password|ओटीपी|पिन|पासवर्ड).{0,24}(?:भेजें|भेजो|बताएं|बताओ|साझा करें|दर्ज करें|भरें|भरिए)"
)
WARNING_RE = [
    (r"(?i)\b(abhi\s+join|limited\s+(?:seats?|time)|today\s+only|jaldi karo|hurry|only\s+\d+\s+seats?|सीमित\s+(?:सीटें|समय)|अभी\s+(?:जुड़ें|भेजें)|आज\s+ही)\b", "R03"),
    (r"(?i)\b(?:join|enter|invite(?:d)? to|closed)\b.{0,40}\b(?:whatsapp|telegram|vip|premium)\b.{0,30}\b(?:group|channel)?\b|\b(?:whatsapp|telegram)\s+(?:vip|premium|private)\s+(?:group|channel)\b|(?:निजी|बंद|प्रीमियम).{0,18}(?:समूह|चैनल|टेलीग्राम|व्हाट्सऐप)|(?:private|band)\s+(?:group|channel).{0,20}(?:join|aao|jao)\b", "R04"),
    (r"(?i)\b(investment\s+adviser|research\s+analyst|stock\s+broker)\b|(?:SEBI|सेबी).{0,28}(?:registered|registration|पंजीकृत|पंजीकरण).{0,32}(?:number|no\.?|नंबर).{0,18}(?:not|missing|नहीं|न देते)", "R05"),
    (r"(?i)\b(insider|sure\s*shot|operator tip|profit screenshot)\b", "R07"),
    (r"(?i)\b(qr|upi|third[- ]party|individual account|send (?:money|funds|payment)|transfer (?:money|funds|payment) to|personal account|private account|different person|भेजो|भेजिए|निजी खाते|व्यक्ति के खाते)\b", "R08"),
    (r"(?i)\b(registration fee|joining fee|refundable (?:deposit|tax)|tax|withdrawal (?:fee|unlock)|unlock fee|release fee|unlock charge|वापसी योग्य कर|अनलॉक शुल्क)\b", "R09"),
    (r"(?i)\b(anydesk|teamviewer|apk|download.{0,30}app|install.{0,30}app|remote access|remote support tool|screen[- ]sharing app)\b", "R10"),
    (r"(?i)\b(?:sebi|nse|bse|npci|cybercrime)[-a-z0-9]*\.(?:com|net|org|xyz)\b", "R11"),
    (r"(?i)\b(bit\.ly|tinyurl|t\.co|wa\.me|goo\.gl|cutt\.ly)\b|https?://(?:\d{1,3}\.){3}\d{1,3}\b|(?:^|[\s/])xn--[a-z0-9-]+", "R12"),
    (r"(?i)\b(secret|keep this.*private|do not tell|add (?:friends?|relatives?))\b", "R15"),
    (r"(?i)\b(withdrawal (?:is )?blocked|cannot withdraw|profit.*app.*(?:no|can't|cannot) withdraw|profit.{0,45}app.{0,55}(?:pay|fee|tax|deposit).{0,35}(?:release|withdraw|unlock)|निकासी.{0,45}(?:शुल्क|कर).{0,35}(?:जमा|भुगतान))\b", "R16"),
]
KNOWN_BRANDS_PATH = Path(__file__).resolve().parents[1] / "data" / "known_brands.json"
OFFICIAL_LINKS_PATH = Path(__file__).resolve().parents[1] / "data" / "official_links.json"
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


def analyze(request, include_ml=True):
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
        finding = build_finding(
            rule_id, TITLES[rule_id], severity, chain_link, match.start(), match.end()
        )
        if not any(item.id == rule_id for item in findings):
            findings.append(finding)

    for pattern, rule_id in CRITICAL_RE:
        if rule_id == "R01":
            match = re.search(pattern, text)
            if match:
                context = text[max(0, match.start() - 32):match.end() + 32]
                negation = r"(?i)\b(?:no|not|never|without|avoid|disclaim|mat|maano)\b|(?:नहीं|मत|बिना|मना)"
                if re.search(negation, context):
                    continue
        add(rule_id, pattern, "critical", "message")
    credential_match = R14_REQUEST.search(text)
    if credential_match:
        preceding = text[max(0, credential_match.start() - 24):credential_match.start()]
        negation = r"(?i)\b(?:never|don't|do not|avoid)\b|(?:^|[\s,;])(?:नहीं|मत|न|ना)(?=$|[\s,;.!?])"
        if not re.search(negation, preceding + credential_match.group()):
            add("R14", R14_REQUEST.pattern, "critical", "message")
    for pattern, rule_id in WARNING_RE:
        chain = "platform" if rule_id in {"R10", "R11", "R12", "R13"} else "payment" if rule_id in {"R08", "R09"} else "message"
        add(rule_id, pattern, "warning", chain)

    special_rules = {"R06", "R11", "R13", "R17", "R18"}
    for rule_id, lexicon in RULE_LEXICONS.items():
        if rule_id in special_rules or any(item.id == rule_id for item in findings):
            continue
        match = find_lexicon_match(text, lexicon.phrases["en"] + lexicon.phrases["hi"] + lexicon.phrases["hinglish"])
        if not match:
            continue
        if rule_id == "R14":
            context = text[max(0, match.start() - 24):match.end()]
            negation = r"(?i)\b(?:never|don't|do not|avoid)\b|(?:^|[\s,;])(?:नहीं|मत|न|ना)(?=$|[\s,;.!?])"
            if re.search(negation, context):
                continue
        if rule_id == "R07":
            context = text[max(0, match.start() - 32):match.end() + 32]
            negation = r"(?i)\b(?:no|not|never|without|avoid|fake|disclaimer|nahi|nahin)\b|(?:नहीं|मत|बिना|नही)"
            if re.search(negation, context):
                continue
        if rule_id == "R01":
            context = text[max(0, match.start() - 32):match.end() + 32]
            negation = r"(?i)\b(?:no|not|never|without|avoid|fake|disclaimer|nahi|nahin|mat|maano)\b|(?:नहीं|मत|बिना|नही)"
            if re.search(negation, context):
                continue
        add(rule_id, re.escape(match.group()), lexicon.severity, lexicon.chain_link)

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

    if include_ml:
        from .ml import pattern_signal
        ml_signal, ml_flagged = pattern_signal(text)
    else:
        ml_signal, ml_flagged = "ML signal: not loaded", False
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

    check_entities = {
        "sebi_number", "upi_id", "domain", "telegram_handle",
        "phone", "ifsc", "crypto_wallet",
    }
    entities_exist = any(entity.type in check_entities for entity in entities)
    offer_or_payment_context = bool(
        findings
        or entities_exist
        or re.search(
            r"(?i)\b(?:invest|investment|offer|profit|return|sip|mutual fund|stock|fund|upi|payment|pay|deposit|fee|join|telegram|whatsapp)\b",
            text,
        )
    )
    overall = overall_level(
        findings,
        mismatch,
        entities_exist,
        offer_or_payment_context,
    )
    chain = build_chain(findings, bool(sebi), claimed, request, mismatch)
    return {
        "language": detect_language(text),
        "entities": entities,
        "findings": findings,
        "chain": chain,
        "overall_level": overall,
        "points_breakdown": points_breakdown(findings),
        "official_checks": json.loads(OFFICIAL_LINKS_PATH.read_text(encoding="utf-8")),
        "disclaimers": [
            "PayPause is a screening aid, not investment advice.",
            "This is not a safety verdict. Absence of warning signs does not establish the offer status.",
        ],
        "engine_version": "1.0.0",
        "ml_signal": ml_signal,
    }
