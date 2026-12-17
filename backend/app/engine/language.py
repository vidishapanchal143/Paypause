import re
import unicodedata


HI_LEXICON = (
    "munafa", "pakka", "abhi", "karo", "paise", "nivesh", "labh",
    "shaamil", "dijiye", "sebi",
)


def detect_language(text: str) -> str:
    devanagari = any("DEVANAGARI" in unicodedata.name(char, "") for char in text)
    gujarati = any("GUJARATI" in unicodedata.name(char, "") for char in text)
    latin = bool(re.search(r"[A-Za-z]", text))
    lowered = text.lower()
    hinglish_hits = sum(word in lowered for word in HI_LEXICON)
    if gujarati:
        return "other"
    if devanagari and latin:
        return "mixed"
    if devanagari:
        return "hi"
    if hinglish_hits:
        return "hinglish"
    if latin:
        return "en"
    return "other"
