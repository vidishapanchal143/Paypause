# Dataset

The generated synthetic corpus contains at least 900 messages, three language groups, at least 40 distinct template groups, and at least 40% benign examples including hard negatives. Every row carries a `template_id`, `source`, `scam_type`, and entity annotations. The seeded generator writes only `data/synthetic/messages.jsonl`.

The handwritten-synthetic corpus is a seen development set. It was used to tune rules, but is excluded from model training, calibration, and hybrid-threshold selection; its metrics are not independent test performance.

Use clearly fictional identities and payment details such as `demo@examplebank` and `example.com`. There is no real-person data in the included corpora. `data/real/README.md` describes the review required before adding any consented or public samples.

Do not inspect or use `data/blind_test/` for development. The regular evaluator never opens that path. Only a human deliberately running `scripts/blind_eval.py` may read CSVs there; it writes aggregate-only metrics and must not be used for training, calibration, threshold selection, tuning, or rule changes.
