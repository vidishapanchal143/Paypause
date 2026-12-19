from fastapi.testclient import TestClient

from app.main import app
from app.engine.normalize import normalize_text
from app.engine.extract import extract_entities


client = TestClient(app)


def test_health():
    assert client.get("/api/health").json() == {"status": "ok", "ml_loaded": True}


def test_pattern_signal_loads_committed_model():
    from app.engine.ml import _load_model, pattern_signal

    _load_model.cache_clear()
    assert _load_model() is not None
    signal, flagged = pattern_signal(
        "Guaranteed monthly profit. Send the payment immediately to claim returns."
    )
    assert signal in {
        "ML signal: text-pattern warning added",
        "ML signal: no secondary warning added",
    }
    assert flagged == (signal == "ML signal: text-pattern warning added")


def test_missing_pattern_model_is_reported_and_health_stays_available(
    monkeypatch, caplog
):
    import logging

    from fastapi.testclient import TestClient
    from app.engine import ml
    from app.main import create_app

    monkeypatch.setattr(
        ml, "MODEL_PATH", ml.MODEL_PATH.with_name("missing-pattern-model.joblib")
    )
    ml._load_model.cache_clear()
    try:
        with caplog.at_level(logging.WARNING, logger="paypause"):
            test_app = create_app()
        response = TestClient(test_app).get("/api/health")
        assert response.json() == {"status": "ok", "ml_loaded": False}
        assert "continuing with rules only" in caplog.text
    finally:
        ml._load_model.cache_clear()


def test_critical_scam():
    response = client.post("/api/analyze", json={
        "message": "Guaranteed 100% profit. Pay now to demo@examplebank.",
    })
    body = response.json()
    assert body["overall_level"] == "HIGH-RISK INDICATORS FOUND"
    assert "R01" in [item["id"] for item in body["findings"]]


def test_benign_without_obvious_indicators():
    body = client.post("/api/analyze", json={"message": "Please review your SIP statement in the official app."}).json()
    assert body["overall_level"] == "NO OBVIOUS INDICATORS FOUND"
    assert "not a safety verdict" in body["disclaimers"][1].lower()


def test_identity_recipient_mismatch():
    body = client.post("/api/analyze", json={
        "message": "Official adviser offer",
        "claimed_identity": "Example Wealth Pvt Ltd",
        "recipient_name": "Different Trader",
    }).json()
    assert body["chain"]["payment"]["status"] == "MISMATCH"
    assert body["overall_level"] == "HIGH-RISK INDICATORS FOUND"


def test_format_sebi_only():
    body = client.post("/api/analyze", json={"message": "Dummy-format adviser ID INH000000123"}).json()
    assert body["entities"][0]["type"] == "sebi_number"
    assert "live" in body["entities"][0]["confidence_note"]


def test_extractor_masks_no_account_content():
    entities = extract_entities("UPI demo@examplebank, call +919876543210")
    kinds = {item.type for item in entities}
    assert {"upi_id", "phone"} <= kinds


def test_normalization_homoglyph_and_obfuscation():
    normalized, offsets = normalize_text("Pay at hxxps://example[.]com")
    assert "https://example.com" in normalized
    assert offsets
