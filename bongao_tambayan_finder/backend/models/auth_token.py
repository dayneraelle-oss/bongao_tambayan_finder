"""One-time tokens for email verification and password reset."""
import hashlib
import secrets
from datetime import datetime, timedelta

from database.connection import db


class AuthToken(db.Model):
    __tablename__ = "auth_tokens"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    purpose = db.Column(db.String(20), nullable=False)
    token_hash = db.Column(db.String(64), nullable=False, unique=True, index=True)
    expires_at = db.Column(db.DateTime, nullable=False)
    used_at = db.Column(db.DateTime)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @staticmethod
    def digest(token: str) -> str:
        return hashlib.sha256(str(token).encode("utf-8")).hexdigest()

    @classmethod
    def issue(cls, user_id: int, purpose: str, hours: int = 24) -> str:
        token = secrets.token_urlsafe(32)
        db.session.add(cls(
            user_id=user_id,
            purpose=purpose,
            token_hash=cls.digest(token),
            expires_at=datetime.utcnow() + timedelta(hours=hours),
        ))
        db.session.commit()
        return token

    @classmethod
    def consume(cls, token: str, purpose: str):
        if not token:
            return None
        row = cls.query.filter_by(token_hash=cls.digest(token),
                                  purpose=purpose, used_at=None).first()
        if not row or row.expires_at < datetime.utcnow():
            return None
        row.used_at = datetime.utcnow()
        db.session.commit()
        return row
