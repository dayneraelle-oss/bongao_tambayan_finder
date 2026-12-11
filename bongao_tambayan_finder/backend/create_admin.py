"""Create or promote an admin account.

Admins cannot self-register through the public UI, so use this CLI to bootstrap
the first administrator (or to reset an admin password).

Usage (from the backend/ directory):
    python create_admin.py --email admin@example.com --password "change-me" \
        --name "Site Admin"

If the email already exists it is promoted to admin, verified, and its password
is updated.
"""
import argparse
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app
from database.connection import db
from models.user import User

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def main() -> int:
    parser = argparse.ArgumentParser(
        description="Create or promote an admin account.")
    parser.add_argument("--email", required=True, help="Admin email address")
    parser.add_argument("--password", required=True, help="Admin password")
    parser.add_argument("--name", default="", help="Display name (optional)")
    args = parser.parse_args()

    email = args.email.strip().lower()
    password = args.password
    if len(password) < 6:
        parser.error("password must be at least 6 characters")

    app = create_app(BASE_DIR)
    with app.app_context():
        user = User.query.filter_by(email=email).first()
        if user:
            user.role = "admin"
            user.email_verified = True
            user.set_password(password)
            action = "promoted to admin"
        else:
            user = User(
                name=(args.name.strip() or email.split("@")[0])[:120],
                email=email,
                role="admin",
                email_verified=True,
            )
            user.set_password(password)
            db.session.add(user)
            action = "created as admin"
        db.session.commit()
        print(f"OK: {email} {action}.")

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
