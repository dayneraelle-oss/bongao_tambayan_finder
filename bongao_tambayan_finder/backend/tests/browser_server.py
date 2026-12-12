"""Serve the built SPA against isolated, disposable browser-test data."""
import os
import sys
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import create_app
from database.connection import db
from models.user import User


if __name__ == '__main__':
    with TemporaryDirectory(ignore_cleanup_errors=True) as temp:
        os.environ.update(DATABASE_URL=f'sqlite:///{Path(temp, "browser.db").as_posix()}',
                          JWT_SECRET_KEY='isolated-browser-test-secret-key', AUTO_BACKUP='0',
                          AUTO_APPROVE_BUSINESSES='0', UPLOAD_DIR=str(Path(temp, 'uploads')))
        app = create_app(base_dir=temp)
        with app.app_context():
            for role in ('admin', 'owner', 'user'):
                user = User(name=f'Browser {role}', email=f'{role}@example.com',
                            role=role, email_verified=True)
                user.set_password('Browser-test-password')
                db.session.add(user)
            db.session.commit()
        app.run(host='127.0.0.1', port=5055, use_reloader=False)
