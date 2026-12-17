# Decisions

- Ambiguity is resolved conservatively: unknown remains unknown.
- Name matching uses only values entered by the user.
- SEBI numbers are format-checked; no live lookup is performed.
- The optional calibrated text model is trained only on synthetic data. Production decisions remain rules-led; the model can add a warning but cannot remove a rule finding.
- The hand-written evaluation corpus is a seen development set and is not used for model training, calibration, or threshold selection.
- `data/blind_test/` is never opened by the agent. The evaluator reports aggregate metrics only if a human supplies it.
- Normative spec text is excluded from the forbidden-word content scan because it quotes prohibited terms in order to prohibit them; API/UI/translations/product docs remain scanned.
