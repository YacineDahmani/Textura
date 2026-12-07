import os
import pytest
from fastapi.testclient import TestClient

# Import app to test
from main import app
from limiter import limiter

client = TestClient(app)

def test_pydantic_input_size_limit_success():
    """
    Test that inputs under/at 500,000 characters pass Pydantic validation.
    """
    payload = {
        "input": "A" * 500_000,
        "options": {"mode": "encode", "urlSafe": False}
    }
    response = client.post("/api/encode/base64", json=payload)
    # This should pass Pydantic validation (it will return 200)
    assert response.status_code == 200

def test_pydantic_input_size_limit_exceeded():
    """
    Test that inputs exceeding 500,000 characters are rejected with a 422 validation error.
    """
    payload = {
        "input": "A" * 500_001,
        "options": {"mode": "encode", "urlSafe": False}
    }
    response = client.post("/api/encode/base64", json=payload)
    # This should be rejected by Pydantic (status 422)
    assert response.status_code == 422
    
    # Check that other routers with input limits also reject large inputs
    payload_hash = {
        "input": "A" * 500_001,
        "options": {}
    }
    response_hash = client.post("/api/hash/generate", json=payload_hash)
    assert response_hash.status_code == 422

    payload_text = {
        "input": "A" * 500_001,
        "options": {"pattern": "A", "mode": "test"}
    }
    response_text = client.post("/api/text/regex", json=payload_text)
    assert response_text.status_code == 422

def test_cors_origin_dynamic():
    """
    Test that the CORS headers are dynamic and reflect ALLOWED_ORIGIN.
    """
    # Origin matching configured allowed origins
    headers = {"Origin": "http://localhost:5173"}
    response = client.options("/api/health", headers=headers)
    assert response.headers.get("access-control-allow-origin") == "http://localhost:5173"

    # Origin NOT matching allowed origins (should not return access-control-allow-origin)
    headers_invalid = {"Origin": "https://malicious-site.com"}
    response_invalid = client.options("/api/health", headers=headers_invalid)
    assert "access-control-allow-origin" not in response_invalid.headers

def test_rate_limiting():
    """
    Test rate limiting on the hash/generate endpoint (limit 30/minute).
    Since we are using an in-memory limiter, rapid subsequent calls should trigger a 429.
    """
    # Reset limiter for this test
    limiter.reset()

    payload = {"input": "test", "options": {}}
    
    # Send requests in rapid succession
    limit_hit = False
    for _ in range(40):
        response = client.post("/api/hash/generate", json=payload)
        if response.status_code == 429:
            limit_hit = True
            assert "Rate limit exceeded" in response.json().get("error", "")
            break
            
    assert limit_hit, "Rate limiting did not trigger a 429 after 40 rapid requests"


def test_security_headers_present():
    response = client.get("/api/health")
    assert response.status_code == 200
    assert response.headers.get("x-content-type-options") == "nosniff"
    assert response.headers.get("x-frame-options") == "DENY"
    assert response.headers.get("referrer-policy") == "no-referrer"
    assert "default-src 'none'" in response.headers.get("content-security-policy", "")


def test_cors_wildcard_rejected():
    from main import _parse_allowed_origins

    assert _parse_allowed_origins("*") == ["http://localhost:5173"]
    assert _parse_allowed_origins("*, https://app.example.com/") == ["https://app.example.com"]


def test_regex_redos_rejected():
    limiter.reset()
    payload = {
        "input": "a" * 35 + "!",
        "options": {"pattern": "(a+)+$", "mode": "test"},
    }
    response = client.post("/api/text/regex", json=payload)
    assert response.status_code == 400
    assert "ReDoS" in response.json().get("detail", "")


def test_regex_invalid_options_rejected():
    limiter.reset()
    response = client.post(
        "/api/text/regex",
        json={"input": "hello", "options": {"pattern": 123, "mode": "test"}},
    )
    assert response.status_code == 400

    response_mode = client.post(
        "/api/text/regex",
        json={"input": "hello", "options": {"pattern": "h", "mode": "exec"}},
    )
    assert response_mode.status_code == 400


def test_base64_invalid_options_rejected():
    limiter.reset()
    response = client.post(
        "/api/encode/base64",
        json={"input": "hello", "options": {"mode": "invalid", "urlSafe": False}},
    )
    assert response.status_code == 400


def test_parser_oversized_upload_and_path_traversal_filename():
    limiter.reset()
    oversized = b"x" * (5 * 1024 * 1024 + 1)
    response = client.post(
        "/api/parser/parse-file",
        files={"file": ("big.txt", oversized, "text/plain")},
    )
    assert response.status_code == 413

    response_ok = client.post(
        "/api/parser/parse-file",
        files={"file": ("../../etc/passwd.txt", b"safe text", "text/plain")},
    )
    assert response_ok.status_code == 200
    assert response_ok.json()["filename"] == "passwd.txt"