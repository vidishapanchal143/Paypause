# PayPause Evaluation

**Measured on synthetic/hand-written data, not real-world performance.**

- Run date: 2026-12-16T10:12:48.144253+00:00
- Git commit: unavailable
- Dataset sizes: 900 synthetic, 80 hand-written synthetic
- Handwritten set used for training or tuning: no

## Metrics

| Dataset | System | Precision | Recall | F1 | False-positive rate |
|---|---|---:|---:|---:|---:|
| synthetic_grouped_oof | rules_only | 0.8201 | 0.5741 | 0.6754 | 0.1889 |
| synthetic_grouped_oof | ml_only | 1.0000 | 0.9148 | 0.9555 | 0.0000 |
| synthetic_grouped_oof | hybrid | 0.8882 | 1.0000 | 0.9408 | 0.1889 |
| handwritten_external | rules_only | 0.6667 | 0.2632 | 0.3774 | 0.1190 |
| handwritten_external | ml_only | 0.9091 | 0.5263 | 0.6667 | 0.0476 |
| handwritten_external | hybrid | 0.7500 | 0.5526 | 0.6364 | 0.1667 |

## Hybrid versus rules-only

- synthetic_grouped_oof: hybrid is better than rules-only by an F1 delta of 0.2654.
- handwritten_external: hybrid is better than rules-only by an F1 delta of 0.2590.

## Confusion matrices

- synthetic_grouped_oof / rules_only: `{"labels": ["benign", "scam"], "true_negative": 292, "false_positive": 68, "false_negative": 230, "true_positive": 310}`
- synthetic_grouped_oof / ml_only: `{"labels": ["benign", "scam"], "true_negative": 360, "false_positive": 0, "false_negative": 46, "true_positive": 494}`
- synthetic_grouped_oof / hybrid: `{"labels": ["benign", "scam"], "true_negative": 292, "false_positive": 68, "false_negative": 0, "true_positive": 540}`
- handwritten_external / rules_only: `{"labels": ["benign", "scam"], "true_negative": 37, "false_positive": 5, "false_negative": 28, "true_positive": 10}`
- handwritten_external / ml_only: `{"labels": ["benign", "scam"], "true_negative": 40, "false_positive": 2, "false_negative": 18, "true_positive": 20}`
- handwritten_external / hybrid: `{"labels": ["benign", "scam"], "true_negative": 35, "false_positive": 7, "false_negative": 17, "true_positive": 21}`

## Limitations

Scores reflect only synthetic or hand-written synthetic data.
