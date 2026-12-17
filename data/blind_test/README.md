# Blind-test CSV format

This directory is reserved for a human-provided independent evaluation set. Do not add these files to training data, tune rules or thresholds against them, or commit them.

The human may add one or more UTF-8 CSV files with this header:

```csv
text,label,language
"Example message with no private information",benign,en
"Synthetic scam-style example for format testing",scam,hinglish
```

Allowed labels are `benign` and `scam`. `language` is a non-empty language code such as `en`, `hi`, or `hinglish`. Each record requires a non-empty `text`. Keep real personal or financial information out of this directory.

Only a human should run `python scripts/blind_eval.py` after the synthetic model and threshold have been generated (`python ml/train.py` and `python scripts/evaluate.py --skip-blind-test`). Its normal output contains aggregate counts and metrics only and is written to `reports/blind.json`. `--show-errors` is opt-in and prints misclassified message text to the terminal for a human reviewer; do not use it in CI or shared logs.
