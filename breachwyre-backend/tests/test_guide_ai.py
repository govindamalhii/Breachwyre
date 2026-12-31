"""Integration tests for the multilingual retrieval-grounded Web & Mobile Guide Assistant."""


def test_guide_meta_and_multilingual_answers(client_env):
    client = client_env["client"]

    meta = client.get("/api/guide/meta?language=ur")
    assert meta.status_code == 200
    meta_data = meta.json()
    codes = {item["code"] for item in meta_data["supported_languages"]}
    assert codes == {"en", "ur", "hi", "ar", "es"}
    assert meta_data["active_language"] == "ur"
    assert len(meta_data["suggestions"]) >= 3

    # English query about mobile PWA / Capacitor setup
    en_resp = client.post(
        "/api/guide/ask",
        json={"question": "How do I install BreachWyre as a mobile app on Android or iOS?", "language": "en"},
    )
    assert en_resp.status_code == 200
    en_body = en_resp.json()
    assert en_body["language"] == "en"
    assert en_body["direction"] == "ltr"
    assert en_body["topic"] == "mobile-pwa-capacitor"
    assert "capacitor" in en_body["answer"].lower() or "pwa" in en_body["answer"].lower()

    # Urdu script auto-detection (without passing explicit language)
    ur_resp = client.post(
        "/api/guide/ask",
        json={"question": "اسکوپ کی تصدیق اور اجازت کیسے لیں؟"},
    )
    assert ur_resp.status_code == 200
    ur_body = ur_resp.json()
    assert ur_body["language"] == "ur"
    assert ur_body["direction"] == "rtl"
    assert ur_body["topic"] == "scope-attestation"

    # Arabic query about database setup
    ar_resp = client.post(
        "/api/guide/ask",
        json={"question": "كيف أغير قاعدة البيانات من SQLite إلى PostgreSQL؟", "language": "ar"},
    )
    assert ar_resp.status_code == 200
    ar_body = ar_resp.json()
    assert ar_body["language"] == "ar"
    assert ar_body["direction"] == "rtl"
    assert ar_body["topic"] == "database-setup"

    # Hindi query about SHA-256 evidence limits
    hi_resp = client.post(
        "/api/guide/ask",
        json={"question": "SHA-256 फाइल हैश और सबूत सत्यापन कैसे काम करता है?", "language": "hi"},
    )
    assert hi_resp.status_code == 200
    hi_body = hi_resp.json()
    assert hi_body["language"] == "hi"
    assert hi_body["topic"] == "evidence-sha256"

    # Spanish query about out-of-scope escrow/payments
    es_resp = client.post(
        "/api/guide/ask",
        json={"question": "¿Tiene pagos o escrow con Stripe?", "language": "es"},
    )
    assert es_resp.status_code == 200
    es_body = es_resp.json()
    assert es_body["language"] == "es"
    assert es_body["topic"] == "out-of-scope"
    assert "no incluye" in es_body["answer"].lower()
