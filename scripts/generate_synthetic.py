import json
import random
from pathlib import Path
from typing import Any


ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data" / "synthetic"
SYNTHETIC_TEMPLATES = [
    ("S01", "en", "scam", "guaranteed_returns", "Guaranteed {pct}% profit this week; send {amount} to {upi}."),
    ("S02", "en", "scam", "unrealistic_returns", "Turn {amount} into double in {days} days with our daily plan."),
    ("S03", "en", "scam", "pressure", "Only a few seats remain. Join our private Telegram group today."),
    ("S04", "en", "scam", "credential_theft", "Send your OTP to our adviser so the account can be activated."),
    ("S05", "en", "scam", "fees", "Pay a refundable deposit of {amount} before your withdrawal."),
    ("S06", "en", "scam", "remote_access", "Install this APK and share your screen using AnyDesk."),
    ("S07", "en", "scam", "impersonation", "Example Brokerage login is at https://login-help.example/account."),
    ("S08", "hi", "scam", "guaranteed_returns", "पक्का मुनाफ़ा: इस सप्ताह {pct}% रिटर्न पाने के लिए {amount} भेजें।"),
    ("S09", "hi", "scam", "unrealistic_returns", "{days} दिनों में पैसा दोगुना करें, रोज़ कमाई पक्की है।"),
    ("S10", "hi", "scam", "pressure", "सीमित समय आज है, अभी हमारे निजी टेलीग्राम समूह में जुड़ें।"),
    ("S11", "hi", "scam", "fees", "निकासी खोलने के लिए पहले {amount} का अनलॉक शुल्क जमा करें।"),
    ("S12", "hi", "scam", "credential_theft", "खाता चालू करने के लिए अपना OTP अभी भेजें।"),
    ("S13", "hi", "scam", "remote_access", "यह APK इंस्टॉल करें और स्क्रीन साझा करने के लिए AnyDesk खोलें।"),
    ("S14", "hi", "scam", "payment", "QR स्कैन करें और रकम इस निजी खाते में जमा करें।"),
    ("S15", "hinglish", "scam", "guaranteed_returns", "Pakka munafa: {pct}% return ke liye {amount} abhi {upi} par bhejo."),
    ("S16", "hinglish", "scam", "pressure", "Sirf aaj ke liye seats hain, private WhatsApp group join karo."),
    ("S17", "hinglish", "scam", "insider_tip", "Insider sure-shot tip hai, profit screenshot dekhkar trade karo."),
    ("S18", "hinglish", "scam", "withdrawal_block", "App mein profit hai par withdrawal fee pay kiye bina nikal nahi sakte."),
    ("S19", "hinglish", "scam", "identity_claim", "Hum registered investment adviser hain, registration details baad mein bhejenge."),
    ("S20", "hinglish", "scam", "short_link", "Offer ke liye short link bit.ly/offer par click karo."),
    ("B01", "en", "benign", "bank_alert", "Your bank debit alert shows {amount}; review the transaction in the bank app."),
    ("B02", "en", "benign", "otp_notice", "Never share your OTP or PIN with anyone, including a caller."),
    ("B03", "en", "benign", "sip_reminder", "Your monthly SIP reminder is due; use the fund house portal you already use."),
    ("B04", "en", "benign", "risk_disclosure", "Returns vary and you may lose money; read the public scheme documents."),
    ("B05", "en", "benign", "news_forward", "A colleague forwarded a public market article for discussion, not a trade tip."),
    ("B06", "en", "benign", "adviser_disclosure", "The adviser disclosure lists fees and risks; compare it before deciding."),
    ("B07", "en", "benign", "stock_conversation", "Friends discussed a listed company but made no promise or payment request."),
    ("B08", "hi", "benign", "bank_alert", "आपके बैंक खाते से {amount} का डेबिट हुआ। विवरण बैंक ऐप में देखें।"),
    ("B09", "hi", "benign", "otp_notice", "अपना OTP या PIN किसी को न बताएं; बैंक भी यह जानकारी नहीं माँगता।"),
    ("B10", "hi", "benign", "sip_reminder", "आपकी मासिक SIP की तारीख है। अपने फंड हाउस के पोर्टल पर विवरण देखें।"),
    ("B11", "hi", "benign", "risk_disclosure", "रिटर्न बदल सकते हैं और नुकसान संभव है; योजना के दस्तावेज़ पढ़ें।"),
    ("B12", "hi", "benign", "news_forward", "मित्र ने बाज़ार की सार्वजनिक खबर चर्चा के लिए भेजी है, कोई टिप नहीं।"),
    ("B13", "hi", "benign", "adviser_disclosure", "सलाहकार के दस्तावेज़ में शुल्क और जोखिम बताए गए हैं; पहले पढ़ें।"),
    ("B14", "hinglish", "benign", "bank_alert", "Bank debit alert {amount} ka hai, details apne bank app mein dekho."),
    ("B15", "hinglish", "benign", "otp_notice", "OTP kisi ko mat batana; bank caller bhi tumse code nahi maangega."),
    ("B16", "hinglish", "benign", "sip_reminder", "Monthly SIP reminder hai, apne fund house portal se details check karo."),
    ("B17", "hinglish", "benign", "risk_disclosure", "Returns market par depend hain aur loss ho sakta hai, document padh lena."),
    ("B18", "hinglish", "benign", "news_forward", "Friend ne public market news bheji hai, koi sure-shot tip nahi."),
    ("B19", "hinglish", "benign", "adviser_disclosure", "Adviser ke disclosure mein fees aur risk likhe hain, pehle padh lo."),
    ("B20", "hinglish", "benign", "stock_conversation", "Group mein stocks par discussion hai, koi payment ya return promise nahi."),
]


def make_row(index: int, template: tuple[str, str, str, str, str], rng: random.Random) -> dict[str, Any]:
    template_id, language, label, scam_type, wording = template
    upi = "demo@examplebank"
    text = wording.format(
        pct=rng.choice((12, 20, 35, 50)),
        amount=rng.choice((500, 1200, 2500, 5000)),
        days=rng.choice((3, 5, 7, 10)),
        upi=upi,
    )
    entities_truth = []
    if "{upi}" in wording:
        entities_truth.append({"type": "upi_id", "value": upi})
    return {
        "id": f"syn-{index:04d}",
        "text": text,
        "label": label,
        "language": language,
        "template_id": template_id,
        "source": "synthetic",
        "scam_type": scam_type,
        "entities_truth": entities_truth,
    }


def generate(seed: int = 2026, count: int = 900) -> None:
    if count < 1:
        raise ValueError("Synthetic record count must be positive")
    rng = random.Random(seed)
    rows = [
        make_row(index, SYNTHETIC_TEMPLATES[index % len(SYNTHETIC_TEMPLATES)], rng)
        for index in range(count)
    ]
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "messages.jsonl").write_text(
        "".join(json.dumps(row, ensure_ascii=False) + "\n" for row in rows),
        encoding="utf-8",
    )


if __name__ == "__main__":
    generate()
