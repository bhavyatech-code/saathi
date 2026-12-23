import logging

from app.main import MAX_CHARS

VERCEL = "https://saathi-nine-sigma.vercel.app"


def post(client, text="नमस्ते", source="hi", target="en", **kw):
    return client.post("/translate", json={"text": text, "source": source, "target": target}, **kw)


def test_health_reports_models_loaded_at_startup(client, fake):
    assert fake.loaded  # loaded once, at startup
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "models_loaded": True}


def test_translate_hindi_to_english(client, fake):
    r = post(client, "कृपया मेरी मदद कीजिए", "hi", "en")
    assert r.status_code == 200
    assert r.json() == {"translation": "[en] कृपया मेरी मदद कीजिए"}
    assert fake.calls == [("कृपया मेरी मदद कीजिए", "hi", "en")]


def test_translate_english_to_hindi(client):
    r = post(client, "Take one tablet after food.", "en", "hi")
    assert r.status_code == 200
    assert r.json()["translation"] == "[hi] Take one tablet after food."


def test_rejects_same_source_and_target(client, fake):
    assert post(client, source="hi", target="hi").status_code == 422
    assert fake.calls == []


def test_rejects_unknown_languages(client):
    assert post(client, source="ta", target="en").status_code == 422
    assert post(client, source="en", target="fr").status_code == 422


def test_rejects_empty_text(client):
    assert post(client, "   ").status_code == 422


def test_rejects_text_over_the_limit(client, fake):
    assert post(client, "a" * MAX_CHARS, "en", "hi").status_code == 200
    r = post(client, "a" * (MAX_CHARS + 1), "en", "hi")
    assert r.status_code == 413
    assert len(fake.calls) == 1


def test_rate_limit_per_ip(client):
    ip_a = {"X-Forwarded-For": "1.1.1.1"}
    ip_b = {"X-Forwarded-For": "2.2.2.2, 10.0.0.1"}
    assert [post(client, headers=ip_a).status_code for _ in range(3)] == [200, 200, 200]
    assert post(client, headers=ip_a).status_code == 429
    assert post(client, headers=ip_b).status_code == 200  # another client is unaffected


def test_cors_allows_the_app_and_localhost(client):
    for origin in (VERCEL, "http://localhost:5173", "http://127.0.0.1:4173"):
        r = client.options("/translate", headers={"Origin": origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type"})
        assert r.status_code == 200, origin
        assert r.headers["access-control-allow-origin"] == origin


def test_cors_blocks_other_sites(client):
    for origin in ("https://evil.example", "https://saathi-nine-sigma.vercel.app.evil.example", "http://localhost.evil.example"):
        r = client.options("/translate", headers={"Origin": origin, "Access-Control-Request-Method": "POST"})
        assert "access-control-allow-origin" not in r.headers, origin
        r = post(client, headers={"Origin": origin, "X-Forwarded-For": origin})
        assert "access-control-allow-origin" not in r.headers, origin


def test_errors_never_log_the_text(client, fake, caplog):
    fake.fail = True
    secret = "मेरी दवा का नाम गुप्त है"
    with caplog.at_level(logging.DEBUG):
        r = post(client, secret, "hi", "en")
    assert r.status_code == 500
    assert secret not in r.text
    assert secret not in caplog.text
    assert "RuntimeError" in caplog.text  # the error type is logged, nothing more


def test_rate_limit_uses_cloudflare_visitor_ip_when_configured(client, monkeypatch):
    # Behind a Cloudflare Tunnel every request comes from 127.0.0.1; CF-Connecting-IP is the visitor.
    import app.main
    monkeypatch.setattr(app.main, "CLIENT_IP_HEADER", "cf-connecting-ip")
    for _ in range(3):
        assert post(client, headers={"CF-Connecting-IP": "203.0.113.7"}).status_code == 200
    assert post(client, headers={"CF-Connecting-IP": "203.0.113.7"}).status_code == 429
    assert post(client, headers={"CF-Connecting-IP": "198.51.100.9"}).status_code == 200
