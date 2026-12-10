"""Transactional email with a safe local fallback."""
import smtplib
from email.message import EmailMessage

from flask import current_app


def is_configured() -> bool:
    return bool(current_app.config.get("SMTP_HOST") and
                current_app.config.get("SMTP_FROM"))


def send_mail(to: str, subject: str, body: str) -> bool:
    if not is_configured():
        current_app.logger.info("SMTP not configured; skipped email to %s", to)
        return False
    message = EmailMessage()
    message["From"] = current_app.config["SMTP_FROM"]
    message["To"] = to
    message["Subject"] = subject
    message.set_content(body)
    try:
        with smtplib.SMTP(current_app.config["SMTP_HOST"],
                          current_app.config["SMTP_PORT"], timeout=10) as server:
            if current_app.config["SMTP_USE_TLS"]:
                server.starttls()
            if current_app.config["SMTP_USER"]:
                server.login(current_app.config["SMTP_USER"],
                             current_app.config["SMTP_PASSWORD"])
            server.send_message(message)
        return True
    except Exception:
        current_app.logger.exception("Could not send email to %s", to)
        return False


def verification_body(token: str) -> str:
    url = current_app.config["PUBLIC_BASE_URL"].rstrip("/") + "/auth/verify?token=" + token
    return ("Verify your Bongao Tambayan Finder email:\n" + url +
            "\n\nThis link expires in 24 hours.")


def reset_body(token: str) -> str:
    url = current_app.config["PUBLIC_BASE_URL"].rstrip("/") + "/auth/reset?token=" + token
    return ("Reset your Bongao Tambayan Finder password:\n" + url +
            "\n\nThis link expires in 1 hour. Ignore it if you did not request a reset.")
