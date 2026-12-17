import unicodedata


ZERO_WIDTH = {"\u200b", "\u200c", "\u200d", "\ufeff"}
BIDI = {"\u202a", "\u202b", "\u202c", "\u202d", "\u202e", "\u2066", "\u2067", "\u2068", "\u2069"}
HOMOGlyphS = str.maketrans({
    "\u0430": "a", "\u0435": "e", "\u043e": "o", "\u0440": "p",
    "\u0441": "c", "\u0443": "y", "\u0445": "x", "\u0456": "i",
    "\u00e9": "e", "\u00eb": "e", "\u00ef": "i", "\u00f6": "o",
})


def normalize_text(text: str) -> tuple[str, list[int]]:
    normalized = unicodedata.normalize("NFKC", text)
    result: list[str] = []
    offsets: list[int] = []
    for original_index, char in enumerate(normalized):
        if char in ZERO_WIDTH or char in BIDI:
            continue
        if char.isdigit() and unicodedata.name(char, "").startswith("DEVANAGARI DIGIT"):
            char = str(unicodedata.decimal(char))
        char = char.translate(HOMOGlyphS)
        result.append(char)
        offsets.append(original_index)

    folded = "".join(result)
    import re
    folded = re.sub(r"\s*\[\.\]\s*|\s+dot\s+", ".", folded, flags=re.I)
    folded = re.sub(r"hxxps?", lambda m: "https" if m.group().lower().startswith("hxxps") else "http", folded, flags=re.I)
    folded = re.sub(r"\s+", " ", folded).strip()

    # Rebuilding offsets after whitespace and substitutions is outside the scope of
    # exact highlight offsets; the original-offset mapping is retained for entities.
    return folded.lower(), offsets
