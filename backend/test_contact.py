import base64

import pytest
from fastapi.testclient import TestClient

import email_service
import main

client = TestClient(main.app)
VALID = {"email": "lecteur@example.com", "message": "Bonjour"}


@pytest.fixture
def sent(monkeypatch):
    messages = []

    async def fake_send(message, **kwargs):
        messages.append((message, kwargs))

    monkeypatch.setattr(email_service.aiosmtplib, "send", fake_send)
    monkeypatch.setenv("SMTP_HOST", "smtp.test")
    monkeypatch.setenv("SMTP_PORT", "465")
    monkeypatch.setenv("SMTP_USER", "contact@example.com")
    monkeypatch.setenv("SMTP_PASSWORD", "x")
    monkeypatch.setenv("FROM_EMAIL", "contact@example.com")
    monkeypatch.setenv("TO_EMAIL", "contact@example.com")
    return messages


def test_only_the_owner_receives_the_message(sent):
    assert client.post("/contact/", json=VALID).status_code == 200
    [(message, options)] = sent
    assert message["To"] == "contact@example.com"
    assert message["Reply-To"] == "lecteur@example.com"
    assert options["hostname"] == "smtp.test" and options["use_tls"]


def test_attachment_keeps_its_name_and_bytes(sent):
    data = base64.b64encode(b"a,b\n1,2").decode()
    body = VALID | {"attachments": [{"filename": "données.csv", "data": data}]}
    assert client.post("/contact/", json=body).status_code == 200
    [attachment] = sent[0][0].iter_attachments()
    assert attachment.get_filename() == "données.csv"
    assert attachment.get_content() == b"a,b\n1,2"


@pytest.mark.parametrize(
    "change",
    [
        {"email": "pas une adresse"},
        {"email": "a@example.com\nBcc: b@example.com"},
        {"message": "   "},
        {"raison": "inconnue"},
        {"attachments": [{"filename": "a\nb", "data": "YQ=="}]},
    ],
)
def test_invalid_input_is_refused(sent, change):
    assert client.post("/contact/", json=VALID | change).status_code == 422
    assert not sent


def test_attachments_have_a_total_limit(sent, monkeypatch):
    monkeypatch.setattr(main, "MAX_ATTACHMENTS_BYTES", 2)
    body = VALID | {"attachments": [{"filename": "a.bin", "data": "YWJj"}]}
    assert client.post("/contact/", json=body).status_code == 413


def test_smtp_failure_is_reported(sent, monkeypatch):
    async def fail(*args, **kwargs):
        raise OSError("down")

    monkeypatch.setattr(email_service.aiosmtplib, "send", fail)
    assert client.post("/contact/", json=VALID).status_code == 502
