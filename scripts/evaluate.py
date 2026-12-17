"""Evaluate rules and calibrated models without training on development or blind data."""

import argparse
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
BLIND_TEST_DIR = ROOT / "data" / "blind_test"
POSITIVE_LABEL = "scam"
LABELS = ["benign", POSITIVE_LABEL]
OPERATING_POINTS = {
    "high_risk_only": "HIGH-RISK INDICATORS FOUND",
    "high_risk_or_verification_required": (
        "HIGH-RISK INDICATORS FOUND or VERIFICATION REQUIRED"
    ),
}
ML_HIGH_THRESHOLD = 0.5
ML_REVIEW_THRESHOLD = 0.25
HYBRID_THRESHOLD_PATH = ROOT / "ml" / "hybrid_threshold.json"


def load_jsonl(path: Path) -> list[dict[str, Any]]:
    if not path.is_file():
        return []
    with path.open(encoding="utf-8") as source:
        return [json.loads(line) for line in source if line.strip()]


def git_commit() -> str:
    try:
        return subprocess.check_output(
            ["git", "rev-parse", "HEAD"],
            cwd=ROOT,
            text=True,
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


def scam_probabilities(model: Any, texts: list[str]) -> list[float]:
    if not texts:
        return []
    classes = list(model.classes_)
    if POSITIVE_LABEL not in classes:
        raise ValueError("The calibrated model does not expose the expected scam class")
    class_index = classes.index(POSITIVE_LABEL)
    return [float(row[class_index]) for row in model.predict_proba(texts)]


def grouped_oof_probabilities(rows: list[dict[str, Any]]) -> list[float]:
    texts = [row["text"] for row in rows]
    labels = [row["label"] for row in rows]
    groups = [row["template_id"] for row in rows]
    outer_splits = make_group_splits(texts, labels, groups)
    predictions = [0.0] * len(rows)
    for training_indices, validation_indices in outer_splits:
        training_texts = [texts[index] for index in training_indices]
        training_labels = [labels[index] for index in training_indices]
        training_groups = [groups[index] for index in training_indices]
        inner_splits = make_group_splits(
            training_texts, training_labels, training_groups
        )
        model = build_estimator(inner_splits)
        model.fit(training_texts, training_labels)
        fold_probabilities = scam_probabilities(
            model, [texts[index] for index in validation_indices]
        )
        for index, probability in zip(
            validation_indices, fold_probabilities, strict=True
        ):
            predictions[index] = probability
    return predictions


def fitted_model_probabilities(rows: list[dict[str, Any]]) -> list[float]:
    if not MODEL_PATH.exists():
        train()
    model = joblib.load(MODEL_PATH)
    return scam_probabilities(model, [row["text"] for row in rows])


def choose_hybrid_threshold(
    rows: list[dict[str, Any]], probabilities: list[float]
) -> float:
    candidates = sorted({
        float(value)
        for value in probabilities
        if 0.0 <= value <= 1.0
    })
    if not candidates:
        return ML_REVIEW_THRESHOLD
    best_threshold = ML_REVIEW_THRESHOLD
    best_f1 = -1.0
    actual = [row["label"] for row in rows]
    for threshold in candidates:
        predicted = [
            POSITIVE_LABEL if probability >= threshold else "benign"
            for probability in probabilities
        ]
        metrics = metric_summary(actual, predicted)
        if metrics["f1"] > best_f1:
            best_f1 = float(metrics["f1"])
            best_threshold = threshold
    return best_threshold


def rule_levels(rows: list[dict[str, Any]]) -> list[str]:
    return [
        str(analyze(AnalyzeRequest(message=row["text"]), include_ml=False)["overall_level"])
        for row in rows
    ]


def system_levels(
    rows: list[dict[str, Any]],
    ml_probabilities: list[float],
    hybrid_threshold: float = ML_REVIEW_THRESHOLD,
) -> dict[str, list[str]]:
    rules = rule_levels(rows)
    ml = [
        "HIGH-RISK INDICATORS FOUND"
        if probability >= ML_HIGH_THRESHOLD
        else "VERIFICATION REQUIRED"
        if probability >= ML_REVIEW_THRESHOLD
        else "NO OBVIOUS INDICATORS FOUND"
        for probability in ml_probabilities
    ]
    hybrid = [
        "HIGH-RISK INDICATORS FOUND"
        if rule_level == "HIGH-RISK INDICATORS FOUND"
        else "VERIFICATION REQUIRED"
        if rule_level == "VERIFICATION REQUIRED"
        or probability >= hybrid_threshold
        else "NO OBVIOUS INDICATORS FOUND"
        for rule_level, probability in zip(rules, ml_probabilities, strict=True)
    ]
    return {"rules_only": rules, "ml_only": ml, "hybrid": hybrid}


def positive_at(level: str, operating_point: str) -> bool:
    if operating_point == "high_risk_only":
        return level == "HIGH-RISK INDICATORS FOUND"
    return level in {"HIGH-RISK INDICATORS FOUND", "VERIFICATION REQUIRED"}


def metrics_at_point(
    rows: list[dict[str, Any]],
    predictions: dict[str, list[str]],
    operating_point: str,
) -> dict[str, dict[str, Any]]:
    actual = [row["label"] for row in rows]
    return {
        system: metric_summary(
            actual,
            [
                POSITIVE_LABEL if positive_at(level, operating_point) else "benign"
                for level in levels
            ],
        )
        for system, levels in predictions.items()
    }


def benign_false_positives(
    rows: list[dict[str, Any]],
    predictions: dict[str, list[str]],
    operating_point: str,
    dataset_name: str,
) -> dict[str, list[dict[str, str]]]:
    result: dict[str, list[dict[str, str]]] = {}
    for system, levels in predictions.items():
        result[system] = [
            {
                "dataset": dataset_name,
                "system": system,
                "id": str(row.get("id", index)),
                "language": str(row.get("language", "unknown")),
                "text": str(row["text"]),
                "predicted_level": level,
            }
            for index, (row, level) in enumerate(zip(rows, levels, strict=True))
            if row["label"] == "benign" and positive_at(level, operating_point)
        ]
    return result


def operating_point_reports(
    datasets: dict[str, tuple[list[dict[str, Any]], dict[str, list[str]]]],
) -> tuple[dict[str, Any], dict[str, Any]]:
    report: dict[str, Any] = {}
    false_positives: dict[str, Any] = {}
    for operating_point, positive_definition in OPERATING_POINTS.items():
        report[operating_point] = {"positive_definition": positive_definition}
        false_positives[operating_point] = {}
        for dataset_name, (rows, predictions) in datasets.items():
            report[operating_point][dataset_name] = metrics_at_point(
                rows, predictions, operating_point
            )
            false_positives[operating_point][dataset_name] = benign_false_positives(
                rows, predictions, operating_point, dataset_name
            )
    return report, false_positives


def metrics_by_field(
    rows: list[dict[str, Any]],
    predictions: dict[str, list[str]],
    field: str,
) -> dict[str, dict[str, Any]]:
    result: dict[str, dict[str, Any]] = {}
    for value in sorted({str(row.get(field, "unknown")) for row in rows}):
        indices = [
            index for index, row in enumerate(rows)
            if str(row.get(field, "unknown")) == value
        ]
        result[value] = metrics_at_point(
            [rows[index] for index in indices],
            {
                system: [levels[index] for index in indices]
                for system, levels in predictions.items()
            },
            "high_risk_only",
        )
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
                counts.setdefault(
                    entity_type,
                    {"true_positive": 0, "false_positive": 0, "false_negative": 0},
                )
            for entity in expected & found:
                counts[entity[0]]["true_positive"] += 1
            for entity in found - expected:
                counts[entity[0]]["false_positive"] += 1
            for entity in expected - found:
                counts[entity[0]]["false_negative"] += 1
    for values in counts.values():
        tp, fp, fn = (
            values["true_positive"],
            values["false_positive"],
            values["false_negative"],
        )
        values["precision"] = tp / (tp + fp) if tp + fp else 0.0
        values["recall"] = tp / (tp + fn) if tp + fn else 0.0
    return counts


def misclassifications(
    rows: list[dict[str, Any]],
    predictions: dict[str, list[str]],
    dataset_name: str,
) -> list[dict[str, str]]:
    errors = []
    for system, levels in predictions.items():
        for index, (row, level) in enumerate(zip(rows, levels, strict=True)):
            predicted = POSITIVE_LABEL if positive_at(level, "high_risk_only") else "benign"
            if row["label"] != predicted:
                errors.append(
                    {
                        "dataset": dataset_name,
                        "system": system,
                        "id": str(row.get("id", index)),
                        "language": str(row.get("language", "unknown")),
                        "expected": str(row["label"]),
                        "predicted": predicted,
                        "text": str(row["text"]),
                    }
                )
    return errors


def aggregate_blind_metrics(
    rows: list[dict[str, Any]], ml_probabilities: list[float]
) -> dict[str, Any]:
    if len(rows) != len(ml_probabilities):
        raise ValueError("Blind-test rows and predictions must have equal lengths")
    predictions = system_levels(rows, ml_probabilities)
    return {
        "record_count": len(rows),
        "operating_points": {
            point: metrics_at_point(rows, predictions, point)
            for point in OPERATING_POINTS
        },
    }


def blind_test_report(enabled: bool = True) -> dict[str, Any]:
    if not enabled:
        return {
            "status": "skipped",
            "message": "blind test: not checked; use the human-run blind evaluator",
        }
    raise RuntimeError(
        "Blind data is evaluated only by a human running scripts/blind_eval.py"
    )


def evaluate() -> dict[str, Any]:
    synthetic = load_synthetic()
    handwritten = load_jsonl(HANDWRITTEN_PATH)
    if len(handwritten) < 80:
        raise ValueError("Handwritten development set must contain at least 80 records")
    if any(row.get("source") != "handwritten-synthetic" for row in handwritten):
        raise ValueError("Handwritten development records must be marked handwritten-synthetic")

    synthetic_probabilities = grouped_oof_probabilities(synthetic)
    handwritten_probabilities = fitted_model_probabilities(handwritten)
    hybrid_threshold = choose_hybrid_threshold(synthetic, synthetic_probabilities)
    HYBRID_THRESHOLD_PATH.parent.mkdir(parents=True, exist_ok=True)
    HYBRID_THRESHOLD_PATH.write_text(
        json.dumps({
            "threshold": hybrid_threshold,
            "selection_data": "synthetic_grouped_oof",
            "selection_method": "maximum binary scam F1",
        }, indent=2),
        encoding="utf-8",
    )

    datasets = {
        "synthetic_grouped_oof": (
            synthetic,
            system_levels(synthetic, synthetic_probabilities, hybrid_threshold),
        ),
        "handwritten_seen_dev": (
            handwritten,
            system_levels(handwritten, handwritten_probabilities, hybrid_threshold),
        ),
    }
    operating_points, misclassified_benign = operating_point_reports(datasets)
    high_risk_metrics = operating_points["high_risk_only"]
    comparisons = {}
    for dataset_name, systems in high_risk_metrics.items():
        if dataset_name == "positive_definition":
            continue
        delta = systems["hybrid"]["f1"] - systems["rules_only"]["f1"]
        comparisons[dataset_name] = {
            "hybrid_f1_delta_vs_rules": delta,
            "result": "better" if delta > 0 else "worse" if delta < 0 else "equal",
        }

    template_groups = len({row["template_id"] for row in synthetic})
    training_splits = len(
        make_group_splits(
            [row["text"] for row in synthetic],
            [row["label"] for row in synthetic],
            [row["template_id"] for row in synthetic],
        )
    )
    try:
        import sklearn
        sklearn_version = sklearn.__version__
    except ImportError:
        sklearn_version = "unavailable"

    report: dict[str, Any] = {
        "run_date": datetime.now(timezone.utc).isoformat(),
        "git_commit": git_commit(),
        "data_provenance": (
            "synthetic training data; handwritten-synthetic seen development set; "
            "no real-world samples"
        ),
        "training_data": {
            "source": "synthetic",
            "records": len(synthetic),
            "template_id_group_count": template_groups,
            "group_kfold_splits": training_splits,
            "group_field": "template_id",
            "split_strategy": "Nested GroupKFold by template_id; all folds are disjoint by group",
            "handwritten_used_for_model_training_or_calibration": False,
            "handwritten_seen_dev": True,
            "handwritten_used_for_rule_development": True,
            "hybrid_ml_threshold": hybrid_threshold,
            "hybrid_ml_threshold_selection": "maximum binary scam F1 on synthetic grouped OOF probabilities",
        },
        "dataset_sizes": {
            "synthetic": len(synthetic),
            "handwritten_seen_dev": len(handwritten),
        },
        "operating_points": operating_points,
        "metrics": {
            dataset: systems
            for dataset, systems in high_risk_metrics.items()
            if dataset != "positive_definition"
        },
        "hybrid_vs_rules": comparisons,
        "per_language": {
            dataset: metrics_by_field(rows, predictions, "language")
            for dataset, (rows, predictions) in datasets.items()
        },
        "per_scam_type": {
            dataset: metrics_by_field(rows, predictions, "scam_type")
            for dataset, (rows, predictions) in datasets.items()
        },
        "entity_extraction": entity_metrics([synthetic, handwritten]),
        "misclassified_examples": [
            *misclassifications(synthetic, datasets["synthetic_grouped_oof"][1], "synthetic_grouped_oof"),
            *misclassifications(handwritten, datasets["handwritten_seen_dev"][1], "handwritten_seen_dev"),
        ],
        "misclassified_benign": misclassified_benign,
        "thresholds": {
            "ml_high_risk_probability": ML_HIGH_THRESHOLD,
            "ml_verification_probability": ML_REVIEW_THRESHOLD,
            "note": "Fixed diagnostic thresholds; not selected using the handwritten development set.",
        },
        "blind_test": blind_test_report(enabled=False),
        "runtime_versions": {"scikit_learn": sklearn_version},
        "warning": "Measured on synthetic/hand-written data, not real-world performance.",
    }

    report_dir = ROOT / "reports"
    report_dir.mkdir(exist_ok=True)
    (report_dir / "eval.json").write_text(
        json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8"
    )
    markdown = [
        "# PayPause Evaluation",
        "",
        "**Measured on synthetic/hand-written data, not real-world performance.**",
        "",
        f"- Run date: {report['run_date']}",
        f"- Git commit: {report['git_commit']}",
        f"- Data provenance: {report['data_provenance']}",
        f"- Dataset sizes: {len(synthetic)} synthetic, {len(handwritten)} seen handwritten development records",
        f"- Distinct synthetic template groups: {template_groups}",
        f"- GroupKFold splits: {training_splits}",
        f"- {report['blind_test'].get('message') or 'Blind-test status: ' + report['blind_test']['status']}",
        "",
        "## Operating-point metrics",
        "",
    ]
    for point, details in operating_points.items():
        markdown.extend(
            [
                f"### {point.replace('_', ' ').title()}",
                "",
                f"Positive = {details['positive_definition']}.",
                "",
                "| Dataset | System | Precision | Recall | F1 | False-positive rate |",
                "|---|---|---:|---:|---:|---:|",
            ]
        )
        for dataset_name, systems in details.items():
            if dataset_name == "positive_definition":
                continue
            for system, metrics in systems.items():
                markdown.append(
                    f"| {dataset_name} | {system} | {metrics['precision']:.4f} | "
                    f"{metrics['recall']:.4f} | {metrics['f1']:.4f} | "
                    f"{metrics['false_positive_rate']:.4f} |"
                )
    markdown.extend(["", "## Misclassified benign messages", ""])
    for point, dataset_groups in misclassified_benign.items():
        markdown.append(f"### {point.replace('_', ' ').title()}")
        for dataset_name, systems in dataset_groups.items():
            for system, examples in systems.items():
                markdown.append(f"- {dataset_name} / {system}: {len(examples)}")
                markdown.extend(f"  - {item['text']}" for item in examples)
    markdown.extend(
        [
            "",
            "## Limitations",
            "",
            "Synthetic data can overstate performance. The handwritten corpus is a seen development set, not an independent test set. Blind-test reporting, when present, contains aggregate metrics only and is never used for training or tuning.",
        ]
    )
    (report_dir / "eval.md").write_text("\n".join(markdown) + "\n", encoding="utf-8")
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--skip-blind-test",
        action="store_true",
        help="Accepted for compatibility; the regular evaluator never reads blind data",
    )
    parser.parse_args()
    result = evaluate()
    print(json.dumps(result["operating_points"], indent=2, ensure_ascii=False))
