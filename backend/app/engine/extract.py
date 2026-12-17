import ipaddress
import re

from ..schemas import Entity


SEBI_PATTERN = re.compile(r"\bIN[A-Z]\d{9}\b", re.I)
UPI_PATTERN = re.compile(r"\b[A-Za-z0-9._-]{2,}@(?!examplebank\b)(?:ybl|paytm|okaxis|oksbi|okicici|upi|ibl|axl|aubank|idfcbank)\b|\b[A-Za-z0-9._-]{2,}@examplebank\b", re.I)
DOMAIN_PATTERN = re.compile(r"(?<![@\w])(?:https?://)?(?:(?:\d{1,3}\.){3}\d{1,3}|(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63})(?:/[^\s]*)?", re.I)
PHONE_PATTERN = re.compile(r"(?:\+91[-\s]?)?[6-9]\d{9}\b")
IFSC_PATTERN = re.compile(r"\b[A-Z]{4}0[A-Z0-9]{6}\b", re.I)
AMOUNT_PATTERN = re.compile(r"(?:(?:rs\.?|inr|₹)\s*)\d+(?:,\d{3})*(?:\.\d{1,2})?(?![\d.,])", re.I)
TELEGRAM_PATTERN = re.compile(r"(?:^|[\s(])@[A-Za-z0-9_]{5,32}")
CRYPTO_PATTERN = re.compile(r"\b(?:bc1[ac-hj-np-z02-9]{11,71}|0x[a-fA-F0-9]{40}|[13][a-km-zA-HJ-NP-Z1-9]{25,34})\b")


def extract_entities(text: str) -> list[Entity]:
    entities: list[Entity] = []

    patterns = [
        (SEBI_PATTERN, "sebi_number", "Format check only; no live registration verification."),
        (UPI_PATTERN, "upi_id", "A UPI ID is not proof of the recipient's identity or business status."),
        (DOMAIN_PATTERN, "domain", "Link text extracted; reputation has not been checked."),
        (PHONE_PATTERN, "phone", "Phone number format only."),
        (IFSC_PATTERN, "ifsc", "Format check only."),
        (AMOUNT_PATTERN, "amount", "Rupee amount extracted."),
        (TELEGRAM_PATTERN, "telegram_handle", "Handle format only."),
        (CRYPTO_PATTERN, "crypto_wallet", "Wallet-like string; no on-chain verification performed."),
    ]
    for pattern, entity_type, note in patterns:
        for match in pattern.finditer(text):
            value = match.group(0).strip()
            if entity_type == "domain":
                host = value.removeprefix("https://").removeprefix("http://").split("/", 1)[0]
                if re.fullmatch(r"\d{1,3}(?:\.\d{1,3}){3}", host):
                    try:
                        ipaddress.ip_address(host)
                    except ValueError:
                        continue
            entities.append(Entity(value=value, type=entity_type, start=match.start(), end=match.end(), confidence_note=note))
    return sorted(entities, key=lambda item: (item.start, item.end))
