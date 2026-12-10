"""Review model."""
from datetime import datetime

from database.connection import db


class Review(db.Model):
    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    business_id = db.Column(db.Integer, db.ForeignKey("businesses.id"), nullable=False)
    rating = db.Column(db.Integer, nullable=False)  # 1-5
    comment = db.Column(db.Text, default="")
    owner_reply = db.Column(db.Text, default="")
    owner_replied_at = db.Column(db.DateTime, nullable=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint("user_id", "business_id", name="uq_user_business_review"),
    )

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_name": self.user.name if getattr(self, "user", None) else None,
            "business_id": self.business_id,
            "rating": self.rating,
            "comment": self.comment,
            "owner_reply": self.owner_reply or "",
            "owner_replied_at": self.owner_replied_at.isoformat() if self.owner_replied_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
