# Decisions

- Ambiguity is resolved conservatively: unknown remains unknown.
- Name matching uses only values entered by the user.
- SEBI numbers are format-checked; no live lookup is performed.
- The optional calibrated text model is trained only on synthetic data. Production decisions remain rules-led; the model can add a warning but cannot remove a rule finding.
- The hand-written evaluation corpus is a seen development set used to tune rules; it is not used for model training, calibration, or threshold selection.
- The regular evaluator never opens `data/blind_test/`. Only a human deliberately running `scripts/blind_eval.py` may read it; the default report contains aggregates only.
- The optional calibrated text model artifact is committed and copied into `/ml` from the repository-root Docker build context. Versioning it keeps clean clones and Render builds able to load the model without training during deployment.
- An UNKNOWN chain state is not a standalone overall-level escalation. It can raise review only alongside an offer, payment request, rule finding or check-worthy extracted entity.
- Normative spec text is excluded from the forbidden-word content scan because it quotes prohibited terms in order to prohibit them; API/UI/translations/product docs remain scanned.
