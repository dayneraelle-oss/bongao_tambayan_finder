"""In-app notifications for users, owners and admins."""
from datetime import datetime

from database.connection import db


class Notification(db.Model):
    __tablename__ = "notifications"

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id", ondelete="CASCADE"),
                        nullable=False, index=True)
    type = db.Column(db.String(30), default="system", index=True)
    title = db.Column(db.String(150), nullable=False)
    body = db.Column(db.Text, default="")
    link = db.Column(db.String(255), default="")
    is_read = db.Column(db.Boolean, default=False, index=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    user = db.relationship("User", backref=db.backref(
        "notifications", lazy=True, cascade="all, delete-orphan"))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "user_id": self.user_id,
            "type": self.type,
            "title": self.title,
            "body": self.body,
            "link": self.link,
            "is_read": bool(self.is_read),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    @classmethod
    def create(cls, user_id: int, type_: str, title: str, body: str = "",
               link: str = "") -> "Notification":
        item = cls(user_id=user_id, type=type_, title=title,
                   body=body[:500], link=link[:255])
        db.session.add(item)
        db.session.commit()
        return item

    @classmethod
    def notify_admins(cls, type_: str, title: str, body: str = "",
                      link: str = "") -> list:
        from models.user import User
        items = []
        for admin in User.query.filter_by(role="admin").all():
            items.append(cls.create(admin.id, type_, title, body, link))
        return items
