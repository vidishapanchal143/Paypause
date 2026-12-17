"""Evaluate rules, a grouped-CV text model, and their hybrid.

Handwritten examples are held out from every training and model-selection step.
"""

import json
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import joblib
from sklearn.metrics import confusion_matrix

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "backend"))

from app.engine.extract import extract_entities  # noqa: E402
from app.engine.rules import analyze  # noqa: E402
from app.schemas import AnalyzeRequest  # noqa: E402
from ml.train import (  # noqa: E402
    MODEL_PATH,
    build_estimator,
    load_synthetic,
    make_group_splits,
    train,
)

SYNTHETIC_PATH = ROOT / "data" / "synthetic" / "messages.jsonl"
HANDWRITTEN_PATH = ROOT / "data" / "handwritten_eval" / "messages.jsonl"
POSITIVE_LABEL = "scam"
LABELS = ["benign", POSITIVE_LABEL]


def load_jsonl(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    with path.open(encoding="utf-8") as source:
        return [json.loads(line) for line in source if line.strip()]


def git_commit() -> str:
    try:
        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"], cwd=ROOT, text=True,
            stderr=subprocess.DEVNULL,
        ).strip()
    except (FileNotFoundError, subprocess.CalledProcessError):
        return "unavailable"


def metric_summary(actual: list[str], predicted: list[str]) -> dict[str, Any]:
    matrix = confusion_matrix(actual, predicted, labels=LABELS)
    tn, fp, fn, tp = (int(value) for value in matrix.ravel())
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    false_positive_rate = fp / (fp + tn) if fp + tn else 0.0
    return {
        "precision": precision,
        "recall": recall,
        "f1": f1,
        "false_positive_rate": false_positive_rate,
        "confusion_matrix": {
            "labels": LABELS,
            "true_negative": tn,
            "false_positive": fp,
            "false_negative": fn,
            "true_positive": tp,
        },
        "sample_count": len(actual),
    }


def rule_predictions(rows: list[dict[str, Any]]) -> list[str]:
    predictions: list[str] = []
    for row in rows:
        analysis = analyze(AnalyzeRequest(message=row["text"]))
        predictions.append(
            POSITIVE_LABEL
            if analysis["overall_level"] == "HIGH-RISK INDICATORS FOUND"
            else "benign"
        )
    return predictions


def grouped_oof_predictions(rows: list[dict[str, Any]]) -> list[str]:
    texts = [row["text"] for row in rows]
    labels = [row["label"] for row in rows]
    groups = [row["template_id"] for row in rows]
    outer_splits = make_group_splits(texts, labels, groups)
    predictions = ["benign"] * len(rows)
    for train_indices, test_indices in outer_splits:
        train_texts = [texts[index] for index in train_indices]
        train_labels = [labels[index] for index in train_indices]
        train_groups = [groups[index] for index in train_indices]
        inner_splits = make_group_splits(train_texts, train_labels, train_groups)
        model = build_estimator(inner_splits)
        model.fit(train_texts, train_labels)
        fold_predictions = model.predict([texts[index] for index in test_indices])
        for index, prediction in zip(test_indices, fold_predictions, strict=True):
            predictions[index] = str(prediction)
    return predictions


def fitted_model_predictions(rows: list[dict[str, Any]]) -> list[str]:
    if not MODEL_PATH.exists():
        train()
    model = joblib.load(MODEL_PATH)
    return [str(value) for value in model.predict([row["text"] for row in rows])]


def system_predictions(rows: list[dict[str, Any]], ml_predictions: list[str]) -> dict[str, list[str]]:
    rule_only = rule_predictions(rows)
    return {
        "rules_only": rule_only,
        "ml_only": ml_predictions,
        "hybrid": [
            POSITIVE_LABEL if rule == POSITIVE_LABEL or ml == POSITIVE_LABEL else "benign"
            for rule, ml in zip(rule_only, ml_predictions, strict=True)
        ],
    }


def metrics_by_field(
    rows: list[dict[str, Any]], predictions: dict[str, list[str]], field: str
) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    values = sorted({str(row.get(field, "unknown")) for row in rows})
    for value in values:
        indices = [index for index, row in enumerate(rows) if str(row.get(field, "unknown")) == value]
        result[value] = {
            system: metric_summary(
                [rows[index]["label"] for index in indices],
                [predictions[system][index] for index in indices],
            )
            for system in predictions
        }
    return result


def entity_metrics(datasets: list[list[dict[str, Any]]]) -> dict[str, Any]:
    counts: dict[str, dict[str, int]] = {}
    for rows in datasets:
        for row in rows:
            expected = {
                (str(item["type"]), str(item["value"]).casefold())
                for item in row.get("entities_truth", [])
            }
            found = {
                (entity.type, entity.value.casefold())
                for entity in extract_entities(row["text"])
            }
            for entity_type, _ in expected | found:
                counts.setdefault(entity_type, {"true_positive": 0, "false_positive": 0, "false_negative": 0})
            for entity in expected & found:
                counts[entity[0]]["true_positive"] += 1
            for entity in found - expected:
                counts[entity[0]]["false_positive"] += 1
            for entity in expected - found:
                counts[entity[0]]["false_negative"] += 1
    for values in counts.values():
        tp, fp, fn = values["true_positive"], values["false_positive"], values["false_negative"]
        values["precision"] = tp / (tp + fp) if tp + fp else 0.0
        values["recall"] = tp / (tp + fn) if tp + fn else 0.0
    return counts


def misclassifications(
    rows: list[dict[str, Any]], predictions: dict[str, list[str]], dataset_name: str
) -> list[dict[str, str]]:
    errors = []
    for system, predicted_labels in predictions.items():
        for row, predicted in zip(rows, predicted_labels, strict=True):
            if row["label"] != predicted:
                errors.append(
                    {
                        "dataset": dataset_name,
                        "system": system,
                        "id": str(row["id"]),
                        "language": str(row["language"]),
                        "expected": str(row["label"]),
                        "predicted": predicted,
                        "text": str(row["text"]),
                    }
                )
    return errors


def evaluate() -> dict[str, Any]:
    synthetic = load_synthetic()
    handwritten = load_jsonl(HANDWRITTEN_PATH)
    if len(handwritten) < 80:
        raise ValueError("Handwritten evaluation set must contain at least 80 records")
    if any(row.get("source") != "handwritten-synthetic" for row in handwritten):
        raise ValueError("Handwritten evaluation records must be marked handwritten-synthetic")

    synthetic_predictions = system_predictions(synthetic, grouped_oof_predictions(synthetic))
    handwritten_predictions = system_predictions(handwritten, fitted_model_predictions(handwritten))
    reports = {
        "synthetic_grouped_oof": {
            system: metric_summary(
                [row["label"] for row in synthetic], synthetic_predictions[system]
            )
            for system in synthetic_predictions
        },
        "handwritten_external": {
            system: metric_summary(
                [row["label"] for row in handwritten], handwritten_predictions[system]
            )
            for system in handwritten_predictions
        },
    }
    comparison = {}
    for dataset_name, systems in reports.items():
        delta = systems["hybrid"]["f1"] - systems["rules_only"]["f1"]
        comparison[dataset_name] = {
            "hybrid_f1_delta_vs_rules": delta,
            "result": "better" if delta > 0 else "worse" if delta < 0 else "equal",
        }
    errors = misclassifications(synthetic, synthetic_predictions, "synthetic_grouped_oof")
    errors += misclassifications(handwritten, handwritten_predictions, "handwritten_external")
    try:
        import sklearn
        sklearn_version = sklearn.__version__
    except ImportError:
        sklearn_version = "unavailable"

    report: dict[str, Any] = {
        "run_date": datetime.now(timezone.utc).isoformat(),
        "git_commit": git_commit(),
        "data_provenance": "synthetic and handwritten-synthetic only; no real-world samples",
        "training_data": {
            "source": "synthetic",
            "records": len(synthetic),
            "template_id_group_count": len({row["template_id"] for row in synthetic}),
            "group_kfold_splits": len(make_group_splits(
                [row["text"] for row in synthetic],
                [row["label"] for row in synthetic],
                [row["template_id"] for row in synthetic],
            )),
            "group_field": "template_id",
            "split_strategy": "GroupKFold; handwritten evaluation excluded from training and tuning",
            "handwritten_used_for_training_or_tuning": False,
        },
        "dataset_sizes": {"synthetic": len(synthetic), "handwritten": len(handwritten)},
        "metrics": reports,
        "hybrid_vs_rules": comparison,
        "per_language": {
            "synthetic_grouped_oof": metrics_by_field(synthetic, synthetic_predictions, "language"),
            "handwritten_external": metrics_by_field(handwritten, handwritten_predictions, "language"),
        },
        "per_scam_type": {
            "synthetic_grouped_oof": metrics_by_field(synthetic, synthetic_predictions, "scam_type"),
            "handwritten_external": metrics_by_field(handwritten, handwritten_predictions, "scam_type"),
        },
        "entity_extraction": entity_metrics([synthetic, handwritten]),
        "misclassified_examples": errors,
        "runtime_versions": {"scikit_learn": sklearn_version},
        "warning": "Measured on synthetic/hand-written data, not real-world performance.",
    }
    report_dir = ROOT / "reports"
    report_dir.mkdir(exist_ok=True)
    (report_dir / "eval.json").write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    markdown = [
        "# PayPause Evaluation",
        "",
        "**Measured on synthetic/hand-written data, not real-world performance.**",
        "",
        f"- Run date: {report['run_date']}",
        f"- Git commit: {report['git_commit']}",
        f"- Dataset sizes: {len(synthetic)} synthetic, {len(handwritten)} hand-written synthetic",
        "- Handwritten set used for training or tuning: no",
        "",
        "## Metrics",
        "",
        "| Dataset | System | Precision | Recall | F1 | False-positive rate |",
        "|---|---|---:|---:|---:|---:|",
    ]
    for dataset_name, systems in reports.items():
        for system_name, metrics in systems.items():
            markdown.append(
                f"| {dataset_name} | {system_name} | {metrics['precision']:.4f} | "
                f"{metrics['recall']:.4f} | {metrics['f1']:.4f} | "
                f"{metrics['false_positive_rate']:.4f} |"
            )
    markdown.extend(["", "## Hybrid versus rules-only", ""])
    for dataset_name, result in comparison.items():
        markdown.append(
            f"- {dataset_name}: hybrid is {result['result']} than rules-only "
            f"by an F1 delta of {result['hybrid_f1_delta_vs_rules']:.4f}."
        )
    markdown.extend(["", "## Confusion matrices", ""])
    for dataset_name, systems in reports.items():
        for system_name, metrics in systems.items():
            markdown.append(f"- {dataset_name} / {system_name}: `{json.dumps(metrics['confusion_matrix'])}`")
    markdown.extend(["", "## Limitations", "", "Scores reflect only synthetic or hand-written synthetic data."])
    (report_dir / "eval.md").write_text("\n".join(markdown) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    result = evaluate()
    print(json.dumps(result["metrics"], indent=2))
