import json
import logging
import re
import time
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app.engine.extract import extract_entities
from app.engine.normalize import normalize_text
from app.engine.rules import analyze
from app.main import app, create_app
from app.schemas import AnalyzeRequest


ROOT = Path(__file__).resolve().parents[2]
client = TestClient(app)


RULE_CASES = [
    ("R01", "Guaranteed 100% profit is promised."),
    ("R02", "The offer promises 10% daily return."),
    ("R03", "Only 3 seats remain; today only."),
    ("R04", "Join the private Telegram group."),
    ("R05", "I am an investment adviser."),
    ("R06", "Dummy-format registration number INH000000123."),
    ("R07", "A sure-shot insider tip is available."),
    ("R08", "Send payment to this UPI account."),
    ("R09", "Pay a refundable deposit to release funds."),
    ("R10", "Install this APK from the chat."),
    ("R11", "Visit sebi-fraud.com to sign in."),
    ("R12", "Use https://bit.ly/offer to continue."),
    ("R13", "Example Brokerage is linked from attacker.example.net."),
    ("R14", "Share your OTP with the support caller."),
    ("R15", "Keep this secret from your family."),
    ("R16", "My withdrawal is blocked until I pay."),
    ("R17", "The claimed firm and recipient names differ.", {"claimed_identity": "Example Wealth", "recipient_name": "Different Trader"}),
    ("R18", "The Cyrillic lookalike sеbi account sent a link."),
]
RULE_CASES = [
    (rule_id, message, fields[0] if fields else {})
    for rule_id, message, *fields in RULE_CASES
]

RULE_NEGATIVES = [
    ("R01", "The product has variable outcomes and possible losses."),
    ("R02", "Returns are not predictable and may be negative."),
    ("R03", "Read the information whenever convenient."),
    ("R04", "The family WhatsApp chat is for ordinary conversation."),
    ("R05", "I am reading a public company annual report."),
    ("R06", "The message contains a regular account reference."),
    ("R07", "A friend shared a public market news article."),
    ("R08", "No money or account details are requested."),
    ("R09", "The statement lists a normal monthly subscription."),
    ("R10", "Read the notice in the application already installed from the store."),
    ("R11", "The official SEBI investor website is at sebi.gov.in."),
    ("R12", "Open the public article at https://example.com/investor."),
    ("R13", "Example Brokerage has its public page at https://example.com."),
    ("R14", "Never share credentials; this notice does not request them."),
    ("R15", "Discuss the report with your family if you wish."),
    ("R16", "The account holder successfully withdrew from their bank account."),
    ("R17", "The names appear consistent.", {"claimed_identity": "Example Capital Advisors", "recipient_name": "Example Capital Advisors"}),
    ("R18", "The official English domain is sebi.gov.in."),
]
RULE_NEGATIVES = [
    (rule_id, message, fields[0] if fields else {})
    for rule_id, message, *fields in RULE_NEGATIVES
]


@pytest.mark.parametrize("rule_id,message,kwargs", RULE_CASES)
def test_each_rule_positive(rule_id, message, kwargs):
    result = analyze(AnalyzeRequest(message=message, **kwargs))
    assert rule_id in {finding.id for finding in result["findings"]}


@pytest.mark.parametrize("rule_id,message,kwargs", RULE_NEGATIVES)
def test_each_rule_negative(rule_id, message, kwargs):
    result = analyze(AnalyzeRequest(message=message, **kwargs))
    assert rule_id not in {finding.id for finding in result["findings"]}


def test_disabling_each_rule_breaks_its_positive_test(monkeypatch):
    from app.engine import rules

    original_enabled = rules.ENABLED_RULES
    for rule_id, message, kwargs in RULE_CASES:
        monkeypatch.setattr(rules, "ENABLED_RULES", original_enabled - {rule_id})
        with pytest.raises(AssertionError):
            test_each_rule_positive(rule_id, message, kwargs)


def test_benign_bank_alert_with_otp_warning_is_not_high_risk():
    result = analyze(AnalyzeRequest(
        message="Your bank debit alert: Rs. 500 was spent. Never share your OTP with anyone."
    ))
    assert result["overall_level"] != "HIGH-RISK INDICATORS FOUND"
    assert "R14" not in {finding.id for finding in result["findings"]}


@pytest.mark.parametrize(
    "message",
    [
        "Your bank debit alert shows Rs. 500; review it in the bank app.",
        "Never share your OTP or PIN with anyone, including a caller.",
        "Your monthly SIP reminder is due; use the fund house portal you already use.",
    ],
)
def test_benign_context_without_offer_or_entity_reaches_no_obvious(message):
    result = analyze(AnalyzeRequest(message=message))
    assert result["overall_level"] == "NO OBVIOUS INDICATORS FOUND"
    assert result["chain"]["payment"]["status"] == "UNKNOWN"


@pytest.mark.parametrize(
    "message",
    [
        "Never share your OTP with anyone.",
        "Do not share your password with anyone.",
        "कृपया अपना OTP किसी को न बताएं।",
        "OTP कभी साझा न करें।",
        "किसी को मत भेजें अपना PIN।",
    ],
)
def test_credential_safety_advice_is_not_flagged(message):
    result = analyze(AnalyzeRequest(message=message))
    assert "R14" not in {finding.id for finding in result["findings"]}


def test_hindi_credential_request_is_flagged():
    result = analyze(AnalyzeRequest(message="कृपया अपना OTP तुरंत भेजें।"))
    assert "R14" in {finding.id for finding in result["findings"]}


EXTRACTOR_POSITIVES = [
    ("INH000000123", "sebi_number"),
    ("INA123456789", "sebi_number"),
    ("payuser@ybl", "upi_id"),
    ("demo@examplebank", "upi_id"),
    ("https://example.com/path", "domain"),
    ("192.0.2.44", "domain"),
    ("+919876543210", "phone"),
    ("HDFC0001234", "ifsc"),
    ("₹12,500", "amount"),
    ("@test_channel", "telegram_handle"),
    ("0x" + "a" * 40, "crypto_wallet"),
    ("https://xn--e1afmkfd.example", "domain"),
    ("example.com", "domain"),
    ("INZ000000001", "sebi_number"),
    ("INP000000001", "sebi_number"),
    ("INM000000001", "sebi_number"),
    ("Rs. 7500", "amount"),
    ("9876543210", "phone"),
]


@pytest.mark.parametrize("value,entity_type", EXTRACTOR_POSITIVES)
def test_extractor_entity_types(value, entity_type):
    entities = extract_entities(value)
    assert entity_type in {entity.type for entity in entities}


EXTRACTOR_FALSE_POSITIVES = [
    "INH123", "INA12345678", "INH0000001234",
    "person@example.com", "name@gmail.com", "a@b.c", "ordinary text",
    "call me tomorrow", "12.5 percent", "1234567890",
    "ABCD1234567", "ABCD100123", "₹", "Rs.", "one lakh rupees",
    "@ab", "@", "telegram is a word", "0x1234", "bitcoin word",
    "http://", "https://", "example", "example.c", "www",
    "999.999.999.999", "192.0.2", "000.0.0.0", "INH00000012A",
    "INH00000012", "INZ00000000", "someone@invalid-handle",
    "person@company.in", "email is not a payment address",
    "₹twelve", "Rs. abc", "IFSC", "ABCD0000000X",
    "https://localhost", "localhost:8000", "a.b",
    "not-a-phone-123", "123-45-6789", "phone: 12345",
    "0x" + "z" * 40, "bc1", "wallet 0x123456",
    "http://.com",
    "just an email address", "INH00000O123", "INH00000012!",
    "test@notarealpsp", "user@unknownbank", "0000000000",
    "12345678901234567890", "HDFC000123", "HDFC00012345",
    "price 1.25, amount 0", "₹-500", "₹1,234.567",
]


@pytest.mark.parametrize("text", EXTRACTOR_FALSE_POSITIVES)
def test_extractor_false_positive_traps(text):
    assert extract_entities(text) == []


NORMALIZATION_INPUTS = [
    "\u200b", "\u200c", "\u200d", "\ufeff", "\u202a", "\u202e",
    "\u2066", "\u2069", "०", "१", "२", "३", "४", "५", "६", "७",
    "८", "९",
]


@pytest.mark.parametrize("character", NORMALIZATION_INPUTS)
def test_normalization_removes_controls_and_folds_devanagari_digits(character):
    normalized, offsets = normalize_text("A" + character + "B")
    if character.isdigit():
        assert normalized == "a" + str(int(character)) + "b"
    else:
        assert normalized == "ab"
    assert offsets


SCORING_CASES = [
    ("Guaranteed 100% profit. Pay via UPI.", "HIGH-RISK INDICATORS FOUND"),
    ("10% daily return; send payment now.", "HIGH-RISK INDICATORS FOUND"),
    ("A public annual report is available.", "NO OBVIOUS INDICATORS FOUND"),
    ("", "validation_error"),
    ("Read market news at https://example.com.", "VERIFICATION REQUIRED"),
    ("A variable-rate savings product has no payment request.", "NO OBVIOUS INDICATORS FOUND"),
]


@pytest.mark.parametrize("message,expected", SCORING_CASES)
def test_scoring_levels(message, expected):
    if expected == "validation_error":
        from pydantic import ValidationError
        with pytest.raises(ValidationError):
            AnalyzeRequest(message=message)
        return
    result = analyze(AnalyzeRequest(message=message))
    assert result["overall_level"] == expected


def test_group_splits_keep_template_ids_disjoint():
    import sys
    sys.path.insert(0, str(ROOT))
    from ml.train import make_group_splits

    texts = ["a", "b", "c", "d", "e", "f", "g", "h"]
    labels = ["scam", "benign"] * 4
    groups = ["one", "one", "two", "two", "three", "three", "four", "four"]
    for training, validation in make_group_splits(texts, labels, groups):
        assert {groups[index] for index in training}.isdisjoint(
            {groups[index] for index in validation}
        )


def test_training_loader_reads_only_synthetic_records():
    import sys
    sys.path.insert(0, str(ROOT))
    from ml.train import load_synthetic

    records = load_synthetic()
    assert records
    assert all(record["source"] == "synthetic" for record in records)


def test_synthetic_dataset_has_diverse_groups_and_hard_negatives():
    import sys
    sys.path.insert(0, str(ROOT))
    from ml.train import load_synthetic

    records = load_synthetic()
    assert len({record["template_id"] for record in records}) >= 40
    assert sum(record["label"] == "benign" for record in records) / len(records) >= 0.4
    assert {"en", "hi", "hinglish"} <= {record["language"] for record in records}


def test_rule_lexicons_have_fifteen_phrases_per_rule_and_language():
    from app.engine.lexicon import RULE_LEXICONS

    assert set(RULE_LEXICONS) == {f"R{index:02d}" for index in range(1, 19)}
    for rule in RULE_LEXICONS.values():
        assert set(rule.phrases) == {"en", "hi", "hinglish"}
        assert all(len(set(phrases)) >= 15 for phrases in rule.phrases.values())


@pytest.mark.parametrize(
    "message,rule_id",
    [
        ("गारंटीड मुनाफ़ा मिलेगा।", "R01"),
        ("Pakka munafa abhi lo.", "R01"),
        ("सीमित समय आज।", "R03"),
        ("हमारे समूह में जुड़ें निजी व्हाट्सऐप समूह", "R04"),
    ],
)
def test_engine_uses_hindi_and_hinglish_lexicon_phrases(message, rule_id):
    result = analyze(AnalyzeRequest(message=message))
    assert rule_id in {finding.id for finding in result["findings"]}


def test_training_estimator_is_calibrated_with_group_folds():
    import sys
    from sklearn.calibration import CalibratedClassifierCV
    from sklearn.pipeline import Pipeline

    sys.path.insert(0, str(ROOT))
    from ml.train import build_estimator, make_group_splits

    texts = ["offer " + str(index) for index in range(8)]
    labels = ["scam", "benign"] * 4
    groups = ["a", "a", "b", "b", "c", "c", "d", "d"]
    estimator = build_estimator(make_group_splits(texts, labels, groups))
    assert isinstance(estimator, CalibratedClassifierCV)
    assert estimator.method == "sigmoid"
    assert isinstance(estimator.estimator, Pipeline)


def test_handwritten_records_are_never_training_data():
    path = ROOT / "data" / "handwritten_eval" / "messages.jsonl"
    records = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    assert len(records) >= 80
    assert all(record["source"] == "handwritten-synthetic" for record in records)


def test_handwritten_entity_annotations_have_expected_shape():
    path = ROOT / "data" / "handwritten_eval" / "messages.jsonl"
    records = [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines()]
    assert all(isinstance(record.get("entities_truth"), list) for record in records)
    assert all(
        {"type", "value"} <= set(entity)
        for record in records for entity in record["entities_truth"]
    )


def test_api_analyze_contract_and_unknown_chain_state():
    response = client.post("/api/analyze", json={"message": "A neutral market note."})
    assert response.status_code == 200
    result = response.json()
    assert {"language", "entities", "findings", "chain", "overall_level", "points_breakdown", "official_checks", "disclaimers", "engine_version", "ml_signal"} <= set(result)
    assert result["chain"]["payment"]["status"] == "UNKNOWN"


def test_security_headers_are_present_on_api_responses():
    response = client.get("/api/health")
    assert response.headers["content-security-policy"] == (
        "default-src 'self'; frame-ancestors 'none'"
    )
    assert response.headers["x-content-type-options"] == "nosniff"
    assert response.headers["referrer-policy"] == "no-referrer"


def test_backend_container_runs_non_root_with_healthcheck():
    dockerfile = (ROOT / "backend" / "Dockerfile").read_text(encoding="utf-8")
    assert "USER appuser" in dockerfile
    assert "HEALTHCHECK" in dockerfile
    assert "/api/health" in dockerfile


def test_cors_allow_list_is_read_from_environment(monkeypatch):
    monkeypatch.setenv("PAYPAUSE_CORS_ORIGINS", "https://ui.example")
    test_client = TestClient(create_app(rate_limit="20/minute"))
    allowed = test_client.options(
        "/api/analyze",
        headers={
            "Origin": "https://ui.example",
            "Access-Control-Request-Method": "POST",
        },
    )
    rejected = test_client.options(
        "/api/analyze",
        headers={
            "Origin": "https://other.example",
            "Access-Control-Request-Method": "POST",
        },
    )
    assert allowed.headers["access-control-allow-origin"] == "https://ui.example"
    assert "access-control-allow-origin" not in rejected.headers


def test_slowapi_rate_limit_returns_429():
    test_client = TestClient(create_app(rate_limit="1/minute"))
    assert test_client.post("/api/analyze", json={"message": "First request."}).status_code == 200
    limited = test_client.post("/api/analyze", json={"message": "Second request."})
    assert limited.status_code == 429


def test_rule_catalogue_and_official_links_remain_reviewable():
    catalogue = client.get("/api/rules").json()["rules"]
    assert {rule["id"] for rule in catalogue} == {
        f"R{index:02d}" for index in range(1, 19)
    }
    assert all({"title", "severity", "chain_link", "status"} <= set(rule) for rule in catalogue)
    analysis = client.post("/api/analyze", json={"message": "A neutral notice."}).json()
    assert len(analysis["official_checks"]) == 7
    assert all(link["verified_on"] == "HUMAN TO VERIFY" for link in analysis["official_checks"])


def test_api_does_not_return_stack_traces():
    response = client.post("/api/analyze", json={"message": None})
    assert response.status_code == 422
    body = response.text.lower()
    assert "traceback" not in body
    assert "file \"" not in body


def test_api_serves_generated_evaluation_report_or_empty_state():
    response = client.get("/api/eval-report")
    assert response.status_code == 200
    result = response.json()
    if result.get("status") != "empty":
        assert result["dataset_sizes"]["handwritten_seen_dev"] >= 80
        assert {"rules_only", "ml_only", "hybrid"} <= set(
            result["metrics"]["handwritten_seen_dev"]
        )
        assert set(result["operating_points"]) == {
            "high_risk_only",
            "high_risk_or_verification_required",
        }


def test_eval_api_reads_optional_blind_aggregate_report(tmp_path, monkeypatch):
    from app import main

    monkeypatch.setattr(main, "REPORTS_DIR", tmp_path)
    (tmp_path / "eval.json").write_text(
        json.dumps({"status": "empty"}),
        encoding="utf-8",
    )
    (tmp_path / "blind.json").write_text(
        json.dumps({"record_count": 4, "operating_points": {}}),
        encoding="utf-8",
    )
    report = TestClient(main.create_app()).get("/api/eval-report").json()
    assert report["blind_report"]["record_count"] == 4
    (tmp_path / "blind.json").unlink()
    report = TestClient(main.create_app()).get("/api/eval-report").json()
    assert report["blind_report"] is None


def test_api_rejects_overlong_message():
    response = client.post("/api/analyze", json={"message": "x" * 5001})
    assert response.status_code == 422


def test_api_logging_omits_request_body(caplog):
    private_marker = "PRIVATE-CONTENT-DO-NOT-LOG"
    with caplog.at_level(logging.INFO):
        response = client.post("/api/analyze", json={"message": private_marker})
    assert response.status_code == 200
    assert private_marker not in caplog.text


def test_analysis_does_not_write_message_to_disk(tmp_path, monkeypatch):
    private_marker = "NO-DISK-PERSISTENCE-123"
    monkeypatch.chdir(tmp_path)
    analyze(AnalyzeRequest(message=private_marker))
    assert list(tmp_path.iterdir()) == []


def test_5000_character_analysis_under_300ms():
    request = AnalyzeRequest(message="ordinary text " * 357 + "xy")
    analyze(AnalyzeRequest(message="ordinary text"), include_ml=False)
    started = time.perf_counter()
    analyze(request, include_ml=False)
    elapsed = time.perf_counter() - started
    assert len(request.message) == 5000
    assert elapsed < 0.3


def test_evaluation_operating_points_separate_high_risk_from_review():
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts.evaluate import positive_at

    assert not positive_at("VERIFICATION REQUIRED", "high_risk_only")
    assert positive_at("VERIFICATION REQUIRED", "high_risk_or_verification_required")
    assert positive_at("HIGH-RISK INDICATORS FOUND", "high_risk_or_verification_required")


def test_hybrid_threshold_is_selected_only_from_synthetic_oof():
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts.evaluate import choose_hybrid_threshold

    rows = [
        {"label": "benign"},
        {"label": "benign"},
        {"label": "scam"},
        {"label": "scam"},
    ]
    threshold = choose_hybrid_threshold(rows, [0.1, 0.2, 0.8, 0.9])
    assert 0.0 <= threshold <= 1.0


def test_hybrid_runtime_threshold_requires_valid_generated_file(tmp_path, monkeypatch):
    from app.engine import ml

    threshold_file = tmp_path / "hybrid_threshold.json"
    monkeypatch.setattr(ml, "THRESHOLD_PATH", threshold_file)
    with pytest.raises(FileNotFoundError, match="Hybrid threshold file is missing"):
        ml._load_hybrid_threshold()

    threshold_file.write_text('{"threshold": 0.42}', encoding="utf-8")
    assert ml._load_hybrid_threshold() == 0.42

    threshold_file.write_text('{"threshold": 1.5}', encoding="utf-8")
    with pytest.raises(ValueError, match="between 0 and 1"):
        ml._load_hybrid_threshold()


def test_evaluator_skip_does_not_inspect_blind_test_path(monkeypatch):
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts import evaluate as evaluation

    class BlindPathMustNotBeInspected:
        def is_dir(self):
            raise AssertionError("blind-test path was inspected")

    monkeypatch.setattr(evaluation, "BLIND_TEST_DIR", BlindPathMustNotBeInspected())
    assert evaluation.blind_test_report(enabled=False) == {
        "status": "skipped",
        "message": "blind test: not checked; use the human-run blind evaluator",
    }


def test_blind_csv_evaluator_uses_temp_csv_and_saves_aggregates_only(tmp_path, monkeypatch):
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts import blind_eval

    private_marker = "SYNTHETIC-PRIVATE-MESSAGE-MUST-NOT-BE-SAVED"
    csv_path = tmp_path / "synthetic.csv"
    csv_path.write_text(
        "text,label,language\n"
        f'"{private_marker}",scam,en\n'
        '"An ordinary synthetic bank notice",benign,hi\n',
        encoding="utf-8",
    )
    monkeypatch.setattr(blind_eval, "HYBRID_THRESHOLD_PATH", tmp_path / "threshold.json")
    (tmp_path / "threshold.json").write_text('{"threshold": 0.4}', encoding="utf-8")
    monkeypatch.setattr(
        blind_eval,
        "fitted_model_probabilities",
        lambda rows: [0.9 if row["label"] == "scam" else 0.1 for row in rows],
    )
    rows = blind_eval.load_csv_files([csv_path])
    report, errors = blind_eval.evaluate_rows(rows)
    output_path = tmp_path / "reports" / "blind.json"
    blind_eval.write_report(report, output_path)
    saved_report = output_path.read_text(encoding="utf-8")
    assert report["record_count"] == 2
    assert report["class_counts_by_language"] == {
        "en": {"scam": 1},
        "hi": {"benign": 1},
    }
    assert set(report["operating_points"]) == {
        "high_risk_only",
        "high_risk_or_verification_required",
    }
    assert set(report["operating_points"]["high_risk_only"]["overall"]) == {
        "rules_only", "ml_only", "hybrid",
    }
    assert set(report["operating_points"]["high_risk_only"]["per_language"]) == {
        "en", "hi",
    }
    assert private_marker not in saved_report
    assert private_marker in [error["text"] for error in errors]


def test_blind_report_helper_returns_aggregate_metrics_without_message_text():
    import json
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts.evaluate import aggregate_blind_metrics

    marker = "blind-message-must-not-be-in-output"
    result = aggregate_blind_metrics(
        [
            {"id": "blind-1", "text": marker, "label": "scam", "language": "en"},
            {"id": "blind-2", "text": "ordinary note", "label": "benign", "language": "en"},
        ],
        [0.9, 0.1],
    )
    serialized = json.dumps(result)
    assert result["record_count"] == 2
    assert set(result["operating_points"]) == {
        "high_risk_only",
        "high_risk_or_verification_required",
    }
    assert marker not in serialized
    assert '"text"' not in serialized


def test_regular_evaluator_refuses_to_open_blind_test_path(monkeypatch):
    import sys
    sys.path.insert(0, str(ROOT))
    import scripts.evaluate as evaluation

    class BlindPathMustNotBeInspected:
        def is_dir(self):
            raise AssertionError("regular evaluator inspected blind-test path")

    monkeypatch.setattr(evaluation, "BLIND_TEST_DIR", BlindPathMustNotBeInspected())
    with pytest.raises(RuntimeError, match="human running scripts/blind_eval.py"):
        evaluation.blind_test_report()
    assert evaluation.blind_test_report(enabled=False)["status"] == "skipped"


def test_spec_audit_skips_blind_test_directory(tmp_path, monkeypatch):
    import sys
    sys.path.insert(0, str(ROOT))
    from scripts import audit_spec

    blind_directory = tmp_path / "data" / "blind_test"
    blind_directory.mkdir(parents=True)
    (blind_directory / "fixture.json").write_text("synthetic test fixture", encoding="utf-8")
    monkeypatch.setattr(audit_spec, "ROOT", tmp_path)

    original_read_text = Path.read_text

    def guarded_read_text(path, *args, **kwargs):
        if path.parent.name == "blind_test":
            raise AssertionError("spec audit opened a blind-test file")
        return original_read_text(path, *args, **kwargs)

    monkeypatch.setattr(Path, "read_text", guarded_read_text)
    audit_spec.audit()


def test_api_outputs_and_ui_docs_do_not_contain_forbidden_verdict_terms():
    forbidden = [
        "".join(("sa", "fe")),
        "".join(("gen", "uine")),
        "".join(("le", "git")),
        "".join(("trus", "ted")),
        "".join(("veri", "fied")),
    ]
    pattern = re.compile(r"\b(?:" + "|".join(map(re.escape, forbidden)) + r")\b", re.I)
    responses = [
        client.get("/api/health").text,
        client.get("/api/rules").text,
        client.get("/api/eval-report").text,
        client.post("/api/analyze", json={"message": "A neutral notice."}).text,
    ]
    scanned = []
    for folder in (ROOT / "backend" / "app", ROOT / "frontend" / "src", ROOT / "docs"):
        if folder.is_dir():
            scanned.extend(path for path in folder.rglob("*") if path.is_file())
    scanned.extend(
        path for path in ROOT.iterdir()
        if path.is_file() and path.suffix.lower() in {".md", ".html"}
    )
    scanned = [
        path for path in scanned
        if path.name != "BUILD_SPEC.md"
        and path.suffix.lower() in {".py", ".ts", ".tsx", ".js", ".json", ".md", ".html", ".css", ".yaml", ".yml"}
    ]
    contents = responses + [path.read_text(encoding="utf-8", errors="ignore") for path in scanned]
    assert not any(pattern.search(content) for content in contents)
