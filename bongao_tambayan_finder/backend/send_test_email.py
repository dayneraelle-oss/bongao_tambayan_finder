"""Send a test email using the configured SMTP settings.

Usage (from the backend/ directory):
    python send_test_email.py --to you@example.com

Prints whether the SMTP handshake and delivery succeeded. On failure, the
traceback is written to flask.err.log (or the app logger) for details.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from services import mail_service

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def main() -> int:
    parser = argparse.ArgumentParser(description="Send a test email via SMTP.")
    parser.add_argument("--to", required=True, help="Recipient address")
    args = parser.parse_args()

    app = create_app(BASE_DIR)
    with app.app_context():
        cfg = app.config
        if not mail_service.is_configured():
            print("SMTP is not configured: set SMTP_HOST and SMTP_FROM "
                  "(and SMTP_PORT / SMTP_USER / SMTP_PASSWORD) in backend/.env.")
            return 1
        print(f"SMTP host={cfg['SMTP_HOST']} port={cfg['SMTP_PORT']} "
              f"ssl={cfg.get('SMTP_USE_SSL')} tls={cfg['SMTP_USE_TLS']} "
              f"from={cfg['SMTP_FROM']}")
        ok = mail_service.send_mail(
            args.to,
            "Bongao Tambayan Finder test email",
            "If you received this message, outbound email is working.")
        if ok:
            print(f"OK: test email sent to {args.to}.")
            return 0
        print("FAILED: could not send. Check the server log for the traceback.")
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
