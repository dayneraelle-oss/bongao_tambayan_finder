"""Persisted JWT revocation list for logout/password reset."""
from datetime import datetime

from database.connection import db


class TokenBlocklist(db.Model):
    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True)
    jti = db.Column(db.String(36), nullable=False, unique=True, index=True)
    token_type = db.Column(db.String(20), default="access")
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    expires_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    @classmethod
    def add(cls, payload: dict, user_id: int | None = None) -> bool:
        jti = payload.get("jti")
        if not jti or cls.query.filter_by(jti=jti).first():
            return False
        expires = payload.get("exp")
        row = cls(jti=jti,
                  token_type=payload.get("type", "access"),
                  user_id=user_id,
                  expires_at=(datetime.utcfromtimestamp(expires)
                              if expires else None))
        db.session.add(row)
        db.session.commit()
        return True
