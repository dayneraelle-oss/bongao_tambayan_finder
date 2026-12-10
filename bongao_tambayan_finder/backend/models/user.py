"""User model."""
from datetime import datetime
from werkzeug.security import generate_password_hash, check_password_hash

from database.connection import db


class User(db.Model):
    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(120), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(db.String(20), default="user")  # user | owner | admin
    email_verified = db.Column(db.Boolean, default=False, nullable=False)
    firebase_uid = db.Column(db.String(128), unique=True, nullable=True, index=True)
    # Tokens issued before this timestamp are rejected (set on password reset).
    token_invalid_before = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    businesses = db.relationship("Business", backref="owner", lazy=True,
                                 cascade="all, delete-orphan")
    reviews = db.relationship("Review", backref="user", lazy=True,
                              cascade="all, delete-orphan")
    favorites = db.relationship("Favorite", backref="user", lazy=True,
                                cascade="all, delete-orphan")

    def set_password(self, password: str) -> None:
        self.password_hash = generate_password_hash(password)

    def check_password(self, password: str) -> bool:
        return check_password_hash(self.password_hash, password)

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "name": self.name,
            "email": self.email,
            "role": self.role,
            "email_verified": bool(self.email_verified),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
