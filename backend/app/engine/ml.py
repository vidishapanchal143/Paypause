from functools import lru_cache
from pathlib import Path

import joblib  # type: ignore[import-untyped]


MODEL_PATH = Path(__file__).resolve().parents[3] / "ml" / "pattern_model.joblib"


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
    flagged = scam_probability >= 0.85
    if flagged:
        return "ML signal: text-pattern warning added", True
    return "ML signal: no secondary warning added", False
