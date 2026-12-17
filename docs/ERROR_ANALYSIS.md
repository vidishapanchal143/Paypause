# Error analysis

## Dataset and method

The synthetic templates share vocabulary with the rule lexicons. This overlap inflates rules-only synthetic scores; the grouped split prevents template leakage across folds, but it does not make the vocabulary independent of the rules. The handwritten corpus is a **seen development set** and was used to tune rules after error analysis. It is not an independent test set and neither dataset supports a real-world performance claim. The model was trained and cross-validated only on synthetic data. No content from `data/blind_test/` was opened or used.

## High-risk-only comparison

The current report records 17 true positives and 21 false negatives among 38 handwritten scam labels; after the scoring/negation correction, rules-only has no high-risk false positives among 42 handwritten benign messages. The older report had two benign false positives. These are seen-development comparisons, not independent testing.

| Rules-only, handwritten seen development set | Before negation/scoring correction | Current report |
|---|---:|---:|
| Precision | 0.8000 | 0.8947 |
| Recall | 0.2105 | 0.4474 |
| F1 | 0.3333 | 0.5965 |
| False-positive rate | 0.0476 | 0.0000 |
| True positives | 17 | 17 |
| False negatives | 21 | 21 |

The original earlier report also had a lower recall (8/38 true positives); that is an earlier ruleset and is not mixed into this immediate before/after comparison. The current report is generated from the current rule engine and data; see `reports/eval.json`.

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
On the 900-record synthetic grouped out-of-fold set, rules-only high-risk recall is 0.3000 and F1 is 0.4615.

## Before/after scoring and false-positive diagnosis

Diagnosis before the change found operating point B counted every synthetic and handwritten benign message as positive:

```text
DATASET synthetic benign_count 440
OPERATING_POINT_B_FALSE_POSITIVES 440
LEVEL_COUNTS {'VERIFICATION REQUIRED': 440}
FINDING_COMBINATION_COUNTS {'-': 418, 'R07': 22}

DATASET handwritten benign_count 42
OPERATING_POINT_B_FALSE_POSITIVES 42
LEVEL_COUNTS {'VERIFICATION REQUIRED': 40, 'HIGH-RISK INDICATORS FOUND': 2}
FINDING_COMBINATION_COUNTS {'-': 40, 'R01': 2}
```

The result was caused by key/payment/chain UNKNOWN values feeding `entities_exist` or `mismatch == "UNKNOWN"` in overall-level scoring. It was not solely an entity or rule-finding result.

After changing section 6.6 so UNKNOWN affects the chain only, the measured diagnosis was:

```text
DATASET synthetic benign_count 440
OPERATING_POINT_B_FALSE_POSITIVES 0
DATASET handwritten benign_count 42
OPERATING_POINT_B_FALSE_POSITIVES 0
```

Lexicon negation guards removed the repeated R07 hard-negative and the two R01 disclosure/“mat maano” hard negatives.

Before/after high-risk-only seen-development rules-only metrics:

| Rules-only | Before | After |
|---|---:|---:|
| Precision | 0.8947 | 1.0000 |
| Recall | 0.4474 | 0.4474 |
| F1 | 0.5965 | 0.6182 |
| False-positive rate | 0.0476 | 0.0000 |
| True negatives | 40 | 42 |

Operating-point B after the fix:

| Dataset | System | Precision | Recall | F1 | FPR | TN/FP/FN/TP |
|---|---|---:|---:|---:|---:|---|
| Synthetic OOF | Rules-only | 1.0000 | 0.9000 | 0.9474 | 0.0000 | 440/0/46/414 |
| Synthetic OOF | ML-only | 0.7017 | 0.9000 | 0.7886 | 0.4000 | 264/176/46/414 |
| Synthetic OOF | Hybrid | 0.8932 | 1.0000 | 0.9436 | 0.1250 | 385/55/0/460 |
| Handwritten seen-dev | Rules-only | 1.0000 | 0.7895 | 0.8824 | 0.0000 | 42/0/8/30 |
| Handwritten seen-dev | ML-only | 0.7400 | 0.9737 | 0.8409 | 0.3095 | 29/13/1/37 |
| Handwritten seen-dev | Hybrid | 0.8222 | 0.9737 | 0.8916 | 0.1905 | 34/8/1/37 |

At operating point B the hybrid trades fewer missed scam-labelled examples for more false positives: synthetic OOF recall/FPR changes from rules-only 0.9000/0.0000 to hybrid 1.0000/0.1250; handwritten seen-dev changes from 0.7895/0.0000 to 0.9737/0.1905. On this evidence the hybrid is more sensitive and less precise than rules-only, not an unconditional improvement.

The hybrid threshold is `0.3631715288326614`, selected by maximum binary scam F1 on synthetic grouped OOF probabilities only. The handwritten set was used to tune rules but not to choose the model threshold.
