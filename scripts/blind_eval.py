"""Evaluate human-provided blind CSVs; aggregate output excludes message text."""

import argparse
import csv
import json
import sys
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "backend"))

from scripts.evaluate import (  # noqa: E402
    LABELS,
    OPERATING_POINTS,
    MODEL_PATH,
    HYBRID_THRESHOLD_PATH,
    fitted_model_probabilities,
    metrics_at_point,
    positive_at,
    system_levels,
)

DEFAULT_INPUT_DIR = ROOT / "data" / "blind_test"
DEFAULT_OUTPUT_PATH = ROOT / "reports" / "blind.json"


def load_csv_files(paths: list[Path]) -> list[dict[str, str]]:
    rows: list[dict[str, str]] = []
    if not paths:
        raise FileNotFoundError("No blind-test CSV files were provided")
    for path in paths:
        with path.open(newline="", encoding="utf-8-sig") as source:
            reader = csv.DictReader(source)
            required_columns = {"text", "label", "language"}
            if reader.fieldnames is None or not required_columns.issubset(reader.fieldnames):
                raise ValueError(
                    f"{path.name} must contain text,label,language columns"
                )
            for row_number, row in enumerate(reader, start=2):
                text = row.get("text")
                label = (row.get("label") or "").strip().casefold()
                language = (row.get("language") or "").strip().casefold()
                if not isinstance(text, str) or not text.strip():
                    raise ValueError(f"{path.name}:{row_number} has empty text")
                if label not in LABELS:
                    raise ValueError(f"{path.name}:{row_number} has an invalid label")
                if not language:
                    raise ValueError(f"{path.name}:{row_number} has an empty language")
                rows.append({"text": text, "label": label, "language": language})
    if not rows:
        raise ValueError("Blind-test CSV files contain no records")
    return rows


def load_hybrid_threshold() -> float:
    if not HYBRID_THRESHOLD_PATH.is_file():
        raise FileNotFoundError(
            "Hybrid threshold is missing; run scripts/evaluate.py first"
        )
    try:
        threshold = float(
            json.loads(HYBRID_THRESHOLD_PATH.read_text(encoding="utf-8"))["threshold"]
        )
    except (json.JSONDecodeError, KeyError, TypeError, ValueError) as error:
        raise ValueError("Hybrid threshold file is invalid") from error
    if not 0.0 <= threshold <= 1.0:
        raise ValueError("Hybrid threshold must be between 0 and 1")
    return threshold


def misclassified_records(
    rows: list[dict[str, str]],
    predictions: dict[str, list[str]],
) -> list[dict[str, str]]:
    errors = []
    for point in OPERATING_POINTS:
        for system, levels in predictions.items():
            for index, (row, level) in enumerate(zip(rows, levels, strict=True)):
                predicted = "scam" if positive_at(level, point) else "benign"
                if row["label"] != predicted:
                    errors.append({
                        "operating_point": point,
                        "system": system,
                        "index": str(index + 1),
                        "language": row["language"],
                        "expected": row["label"],
                        "predicted": predicted,
                        "text": row["text"],
                    })
    return errors


def evaluate_rows(rows: list[dict[str, str]]) -> tuple[dict[str, Any], list[dict[str, str]]]:
    threshold = load_hybrid_threshold()
    probabilities = fitted_model_probabilities(rows)
    predictions = system_levels(rows, probabilities, threshold)
    errors = misclassified_records(rows, predictions)
    languages = sorted({row["language"] for row in rows})
    class_counts_by_language = {
        language: dict(sorted(
            Counter(row["label"] for row in rows if row["language"] == language).items()
        ))
        for language in languages
    }
    report: dict[str, Any] = {
        "run_date": datetime.now(timezone.utc).isoformat(),
        "data_provenance": "human-provided blind CSV; aggregate metrics only",
        "record_count": len(rows),
        "class_counts": dict(sorted(Counter(row["label"] for row in rows).items())),
        "language_counts": dict(sorted(Counter(row["language"] for row in rows).items())),
        "class_counts_by_language": class_counts_by_language,
        "operating_points": {},
    }
    for point, positive_definition in OPERATING_POINTS.items():
        actual = metrics_at_point(rows, predictions, point)
        report["operating_points"][point] = {
            "positive_definition": positive_definition,
            "overall": actual,
            "per_language": {
                language: metrics_at_point(
                    [row for row in rows if row["language"] == language],
                    {
                        system: [
                            level
                            for row, level in zip(rows, levels, strict=True)
                            if row["language"] == language
                        ]
                        for system, levels in predictions.items()
                    },
                    point,
                )
                for language in languages
            },
        }
    return report, errors


def write_report(report: dict[str, Any], output_path: Path) -> None:
    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(
        json.dumps(report, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "--input-dir",
        type=Path,
        default=DEFAULT_INPUT_DIR,
        help="Directory containing human-provided blind-test CSV files",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=DEFAULT_OUTPUT_PATH,
        help="Aggregate JSON output path",
    )
    parser.add_argument(
        "--show-errors",
        action="store_true",
        help="Explicitly print misclassified messages for human review",
    )
    arguments = parser.parse_args()
    csv_paths = sorted(arguments.input_dir.glob("*.csv"))
    rows = load_csv_files(csv_paths)
    if not MODEL_PATH.is_file():
        raise FileNotFoundError("Trained model is missing; run ml/train.py first")
    report, errors = evaluate_rows(rows)
    write_report(report, arguments.output)
    print(json.dumps(report, indent=2, ensure_ascii=False))
    if arguments.show_errors:
        for error in errors:
            print(
                f"ERROR {error['operating_point']} {error['system']} "
                f"row={error['index']} language={error['language']} "
                f"expected={error['expected']} predicted={error['predicted']}: "
                f"{error['text']}"
            )


if __name__ == "__main__":
    main()
