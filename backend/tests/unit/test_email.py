"""Tests du module d'email : codes par logs et envoi SMTP."""

import logging
from typing import Self

from app.core.config import settings
from app.modules.notifications import email as email_module


class FakeSMTP:
    def __init__(self, host: str, port: int) -> None:
        self.host = host
        self.port = port
        self.messages: list = []

    def __enter__(self) -> Self:
        return self

    def __exit__(self, *args: object) -> bool:
        return False

    def starttls(self) -> None:
        pass

    def login(self, user: str, password: str) -> None:
        pass

    def send_message(self, message: object) -> None:
        self.messages.append(message)


def test_dev_mode_logs_verification_code(monkeypatch, caplog) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", None)

    with caplog.at_level(logging.INFO):
        email_module.send_verification_code("candidat@example.com", "123456")

    assert "123456" in caplog.text
    assert "http://" not in caplog.text


def test_smtp_sends_code_without_link(monkeypatch) -> None:
    monkeypatch.setattr(settings, "SMTP_HOST", "smtp.test")
    monkeypatch.setattr(settings, "SMTP_PORT", 587)
    monkeypatch.setattr(settings, "SMTP_USER", "user")
    monkeypatch.setattr(settings, "SMTP_PASSWORD", "secret")
    monkeypatch.setattr(settings, "SMTP_FROM", "no-reply@test.local")

    fake = FakeSMTP("smtp.test", 587)
    monkeypatch.setattr(email_module.smtplib, "SMTP", lambda host, port: fake)

    email_module.send_password_reset_code("candidat@example.com", "654321")

    assert len(fake.messages) == 1
    content = fake.messages[0].get_content()
    assert "654321" in content
    assert "http://" not in content
    assert fake.messages[0]["Auto-Submitted"] == "auto-generated"
