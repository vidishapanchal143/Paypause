from dataclasses import dataclass
from functools import lru_cache
from itertools import product
from pathlib import Path
import re
from typing import Any

import yaml  # type: ignore[import-untyped]


LEXICON_PATH = Path(__file__).resolve().parents[1] / "data" / "lexicons" / "rule_phrases.yaml"
LANGUAGE_GROUPS = {"en", "hi", "hinglish"}
RULE_IDS = {f"R{index:02d}" for index in range(1, 19)}


@dataclass(frozen=True)
class RuleLexicon:
    severity: str
    chain_link: str
    phrases: dict[str, tuple[str, ...]]


def load_rule_lexicons(path: Path = LEXICON_PATH) -> dict[str, RuleLexicon]:
    with path.open(encoding="utf-8") as source:
        raw: Any = yaml.safe_load(source)
    if not isinstance(raw, dict) or set(raw) != RULE_IDS:
        raise ValueError("Lexicon file must define every rule R01-R18 exactly once")

    lexicons: dict[str, RuleLexicon] = {}
    for rule_id, rule in raw.items():
        language_map = rule.get("languages")
        if not isinstance(language_map, dict) or set(language_map) != LANGUAGE_GROUPS:
            raise ValueError(f"{rule_id} must define en, hi, and hinglish phrases")
        phrase_groups: dict[str, tuple[str, ...]] = {}
        for language, values in language_map.items():
            prefixes = values.get("prefixes")
            suffixes = values.get("suffixes")
            if not isinstance(prefixes, list) or not isinstance(suffixes, list):
                raise ValueError(f"{rule_id}/{language} requires phrase prefixes and suffixes")
            phrases = tuple(
                " ".join((prefix.strip(), suffix.strip()))
                for prefix, suffix in product(prefixes, suffixes)
                if isinstance(prefix, str) and isinstance(suffix, str)
                and prefix.strip() and suffix.strip()
            )
            if len(set(phrases)) < 15:
                raise ValueError(f"{rule_id}/{language} must expand to at least 15 phrases")
            phrase_groups[language] = phrases
        lexicons[rule_id] = RuleLexicon(
            severity=str(rule["severity"]),
            chain_link=str(rule["chain_link"]),
            phrases=phrase_groups,
        )
    return lexicons


RULE_LEXICONS = load_rule_lexicons()


@lru_cache(maxsize=128)
def _phrase_pattern(phrases: tuple[str, ...]) -> re.Pattern[str]:
    alternatives = "|".join(
        re.escape(phrase) for phrase in sorted(set(phrases), key=len, reverse=True)
    )
    return re.compile(rf"(?<!\w)(?:{alternatives})(?!\w)", re.IGNORECASE)


def find_lexicon_match(text: str, phrases: tuple[str, ...]) -> re.Match[str] | None:
    return _phrase_pattern(phrases).search(text)
