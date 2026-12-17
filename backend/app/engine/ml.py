from functools import lru_cache
import json
from pathlib import Path

import joblib  # type: ignore[import-untyped]


MODEL_PATH = Path(__file__).resolve().parents[3] / "ml" / "pattern_model.joblib"
THRESHOLD_PATH = Path(__file__).resolve().parents[3] / "ml" / "hybrid_threshold.json"


def _load_hybrid_threshold() -> float:
    if not THRESHOLD_PATH.is_file():
        raise FileNotFoundError(f"Hybrid threshold file is missing: {THRESHOLD_PATH}")
    try:
        threshold_data = json.loads(THRESHOLD_PATH.read_text(encoding="utf-8"))
        threshold = float(threshold_data["threshold"])
    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as error:
        raise ValueError(f"Invalid hybrid threshold file: {THRESHOLD_PATH}") from error
    if not 0.0 <= threshold <= 1.0:
        raise ValueError(f"Hybrid threshold must be between 0 and 1: {THRESHOLD_PATH}")
    return threshold


@lru_cache(maxsize=1)
def _load_model():
    if not MODEL_PATH.is_file():
        return None
    return joblib.load(MODEL_PATH)


def pattern_signal(text: str) -> tuple[str, bool]:
    model = _load_model()
    if model is None:
        return "ML signal: not loaded", False
    probabilities = model.predict_proba([text])[0]
    classes = list(model.classes_)
    if "scam" not in classes:
        raise ValueError("The pattern model does not expose the expected scam class")
    scam_probability = float(probabilities[classes.index("scam")])
    threshold = _load_hybrid_threshold()
    flagged = scam_probability >= threshold
    if flagged:
        return "ML signal: text-pattern warning added", True
    return "ML signal: no secondary warning added", False
