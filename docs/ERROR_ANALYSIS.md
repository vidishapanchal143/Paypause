# Error analysis

## Dataset and method

The hand-written corpus is a **seen development set**: its phrasing has been reviewed for rule development. It is not an independent test set and must not be used to claim real-world performance. Rules were adjusted from previously observed misses; the model was trained and cross-validated only on synthetic data. No content from `data/blind_test/` was opened or used.

## High-risk-only comparison

The previous report recorded 8 true positives and 30 false negatives among 38 hand-written scam labels. The refreshed report, produced by `scripts/evaluate.py` after rule/lexicon changes, records 17 true positives and 21 false negatives. The two false positives among 42 benign messages remain unchanged.

| Rules-only, handwritten seen development set | Previous report | Refreshed report |
|---|---:|---:|
| Precision | 0.8000 | 0.8947 |
| Recall | 0.2105 | 0.4474 |
| F1 | 0.3333 | 0.5965 |
| False-positive rate | 0.0476 | 0.0476 |
| True positives | 8 | 17 |
| False negatives | 30 | 21 |

These are development comparisons, not independent test measurements. The refreshed report is generated from the current rule engine and data; see `reports/eval.json`.

## Remaining miss patterns

The 21 current high-risk false negatives still show that rules-only recall is limited. The wording gaps found in earlier error review include:

- Return claims expressed as an earnings opportunity or multiplier, including weekly percentages and Hindi/Hinglish alternatives.
- A displayed app profit followed by a refundable tax, release charge, or other payment needed to withdraw.
- Adviser or registration claims that omit a registration number, and dummy-format numbers alongside payment requests.
- Closed-group invitations mixed with urgency, member limits, invitations to recruit relatives, or secrecy.
- Hindi/Hinglish requests involving credentials, screen sharing, APK installation, remote support, or private-account payment.
- Numeric-IP login pages, shortened links, and app-download links combined with credential requests.
- Recipient mismatch phrased as payment to another person rather than an explicit “third party.”

No additional tuning was performed against a blind test set. Any future rule changes must be justified by this analysis or new training-side data, then reported with a fresh evaluation run.

## Other measured outcomes

On the 900-record synthetic grouped out-of-fold set, rules-only high-risk recall is 0.3000 and F1 is 0.4615. On the high-risk-or-verification operating point, rules-only and hybrid false-positive rate is 1.0000 on both current datasets because `VERIFICATION REQUIRED` is counted as positive. This behavior is reported as measured; it is not described as an improvement.
