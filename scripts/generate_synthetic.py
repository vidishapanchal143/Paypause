import json
import random
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "synthetic"


def generate(seed: int = 2026, count: int = 900) -> None:
    random.seed(seed)
    OUT.mkdir(parents=True, exist_ok=True)
    rows = []
    scam_templates = [
        ("guaranteed", "returns", "Guaranteed 100% profit. Pay to demo@examplebank."),
        ("pressure", "pressure", "Limited seats. Abhi join the VIP Telegram channel."),
        ("apk", "apps", "Download the SampleTrade APK and install it now."),
        ("otp", "credentials", "Share your OTP and install AnyDesk."),
    ]
    benign_templates = [
        ("bank_alert", "apps", "Your bank debit alert was received. Review it in the official app."),
        ("sip", "returns", "SIP reminder: use your registered mutual-fund portal."),
        ("otp_notice", "credentials", "Do not share your OTP with anyone."),
        ("news", "pressure", "Friends discussed this stock; this is a news forward."),
    ]
    languages = ("en", "hi", "hinglish")
    for i in range(count):
        benign = i % 5 < 2
        source = scam_templates if not benign else benign_templates
        source_template, template_id, base = random.choice(source)
        language = languages[i % len(languages)]
        if language == "hi" and benign:
            base = "Aapka SIP SMS hai. Sirf official app mein dekhein."
        elif language == "hi" and not benign:
            base = "Pakka munafa 100%. Abhi payment kijiye test@paytm."
        elif language == "hinglish" and not benign:
            base = "Sure shot tip: limited seats, abhi join karo."
        rows.append({
            "id": f"syn-{i:04d}",
            "text": base,
            "label": "benign" if benign else "scam",
            "language": language,
            "template_id": template_id,
            "source": "synthetic",
            "scam_type": source_template if not benign else "hard_negative",
            "entities_truth": (
                [{"type": "upi_id", "value": "demo@examplebank"}]
                if "demo@examplebank" in base else []
            ),
        })
    (OUT / "messages.jsonl").write_text(
        "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows),
        encoding="utf-8",
    )


if __name__ == "__main__":
    generate()
