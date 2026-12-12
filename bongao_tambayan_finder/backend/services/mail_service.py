"""Transactional email with a safe local fallback."""
import smtplib
from email.message import EmailMessage
from ipaddress import ip_address
from urllib.parse import urlencode, urlsplit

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
    host = current_app.config["SMTP_HOST"]
    port = current_app.config["SMTP_PORT"]
    try:
        if current_app.config.get("SMTP_USE_SSL"):
            # Implicit TLS (typically port 465).
            with smtplib.SMTP_SSL(host, port, timeout=10) as server:
                _authenticate_and_send(server, message)
        else:
            with smtplib.SMTP(host, port, timeout=10) as server:
                if current_app.config["SMTP_USE_TLS"]:
                    server.starttls()
                _authenticate_and_send(server, message)
        return True
    except Exception:
        current_app.logger.exception("Could not send email to %s", to)
        return False


def _authenticate_and_send(server, message: EmailMessage) -> None:
    if current_app.config["SMTP_USER"]:
        server.login(current_app.config["SMTP_USER"],
                     current_app.config["SMTP_PASSWORD"])
    server.send_message(message)


def reset_base_url() -> str | None:
    base = current_app.config["PUBLIC_BASE_URL"].strip().rstrip("/")
    try:
        parts = urlsplit(base)
        host = (parts.hostname or "").rstrip(".")
        if (parts.scheme != "https" or not host or parts.username is not None
                or "?" in base or "#" in base or "\\" in base
                or any(c.isspace() for c in base) or host == "localhost"
                or host.endswith(".localhost") or parts.port == 0):
            return None
        try:
            if not ip_address(host).is_global:
                return None
        except ValueError:
            if "." not in host:
                return None
    except ValueError:
        return None
    return base


def reset_body(token: str, base_url: str) -> str:
    url = base_url + "/auth/reset?" + urlencode({"token": token})
    return ("Reset your Bongao Tambayan Finder password:\n" + url +
            "\n\nThis link expires in 1 hour. Ignore it if you did not request a reset.")
