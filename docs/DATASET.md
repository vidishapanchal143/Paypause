# Dataset

The generated synthetic corpus contains at least 900 messages, three language groups, at least 40 distinct template groups, and at least 40% benign examples including hard negatives. Every row carries a `template_id`, `source`, `scam_type`, and entity annotations. The seeded generator writes only `data/synthetic/messages.jsonl`.

The handwritten-synthetic corpus is a seen development set. Its phrasing has been reviewed for rule development, but it is excluded from model training and calibration; its metrics are not independent test performance.

Use clearly fictional identities and payment details such as `demo@examplebank` and `example.com`. There is no real-person data in the included corpora. `data/real/README.md` describes the review required before adding any consented or public samples.

Do not inspect or use `data/blind_test/` for development. The evaluator may report aggregate metrics separately when a human provides that optional directory; it must not emit message text or use that data for training, calibration, tuning, or rule changes.
