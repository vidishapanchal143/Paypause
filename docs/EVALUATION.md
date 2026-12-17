# Evaluation

The evaluation report is generated only from synthetic/hand-written-synthetic data. Synthetic data may overestimate real-world performance. Add consented or public anonymised samples only after checking this repository's privacy rules.

The model is fit on synthetic records only. GroupKFold splits group by `template_id`; the hand-written evaluation corpus is excluded from fitting, calibration, and model-selection. Its report is an external, held-out evaluation and must not be used to tune thresholds or rules.

The report contains separate rules-only, ML-only, and hybrid metrics, plus language/scam-type slices, confusion matrices, entity-extraction counts, and misclassified synthetic examples. These values do not predict performance on real offers.
