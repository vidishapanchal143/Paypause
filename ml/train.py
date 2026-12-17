"""Train the optional calibrated text model using synthetic data only."""

import json
from pathlib import Path
from typing import Any

import joblib
from sklearn.calibration import CalibratedClassifierCV
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import Pipeline
from sklearn.pipeline import FeatureUnion


ROOT = Path(__file__).resolve().parents[1]
SYNTHETIC_PATH = ROOT / "data" / "synthetic" / "messages.jsonl"
MODEL_PATH = ROOT / "ml" / "pattern_model.joblib"


def load_synthetic() -> list[dict[str, Any]]:
    if not SYNTHETIC_PATH.exists():
        raise FileNotFoundError(f"Synthetic training file is missing: {SYNTHETIC_PATH}")
    with SYNTHETIC_PATH.open(encoding="utf-8") as source:
        rows = [json.loads(line) for line in source if line.strip()]
    if not rows:
        raise ValueError("Synthetic training file contains no records")
    if any(row.get("source") != "synthetic" for row in rows):
        raise ValueError("Training accepts only records marked synthetic")
    if any(not row.get("template_id") for row in rows):
        raise ValueError("Every training row must have a template_id")
    return rows


def make_group_splits(
    texts: list[str], labels: list[str], groups: list[str], requested_splits: int = 5
) -> list[tuple[list[int], list[int]]]:
    unique_groups = len(set(groups))
    splits = min(requested_splits, unique_groups)
    if splits < 2:
        raise ValueError("At least two distinct template_id groups are required")
    splitter = GroupKFold(n_splits=splits)
    return [
        (train_indices.tolist(), test_indices.tolist())
        for train_indices, test_indices in splitter.split(texts, labels, groups)
    ]


def build_estimator(cv: list[tuple[list[int], list[int]]]) -> CalibratedClassifierCV:
    features = FeatureUnion(
        [
            (
                "word",
                TfidfVectorizer(
                    analyzer="word", ngram_range=(1, 2), max_features=30000,
                    sublinear_tf=True,
                ),
            ),
            (
                "char",
                TfidfVectorizer(
                    analyzer="char", ngram_range=(2, 5), max_features=50000,
                    sublinear_tf=True,
                ),
            ),
        ]
    )
    classifier = Pipeline(
        [
            ("features", features),
            (
                "logistic",
                LogisticRegression(
                    class_weight="balanced", max_iter=1000, random_state=2026,
                    solver="liblinear",
                ),
            ),
        ]
    )
    return CalibratedClassifierCV(estimator=classifier, method="sigmoid", cv=cv)


def train() -> Path:
    rows = load_synthetic()
    texts = [row["text"] for row in rows]
    labels = [row["label"] for row in rows]
    groups = [row["template_id"] for row in rows]
    if len(set(labels)) < 2:
        raise ValueError("Training data must contain both labels")
    cv = make_group_splits(texts, labels, groups)
    for training_indices, validation_indices in cv:
        overlap = set(groups[index] for index in training_indices) & set(
            groups[index] for index in validation_indices
        )
        if overlap:
            raise RuntimeError("Group leakage detected across template_id split")

    model = build_estimator(cv)
    model.fit(texts, labels)
    MODEL_PATH.parent.mkdir(parents=True, exist_ok=True)
    joblib.dump(model, MODEL_PATH)
    return MODEL_PATH


if __name__ == "__main__":
    print(f"Trained model written to {train()}")
