"""Seller posts (photo updates/announcements) + likes + comments.

This is the Facebook-style social layer:
  - Sellers (business owners) publish posts with photos on their spot.
  - Customers like posts and write comments (feedback).
"""
from datetime import datetime

from database.connection import db


class Post(db.Model):
    __tablename__ = "posts"

    id = db.Column(db.Integer, primary_key=True)
    business_id = db.Column(db.Integer, db.ForeignKey("businesses.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    caption = db.Column(db.Text, default="")
    image = db.Column(db.String(255), nullable=True)
    like_count = db.Column(db.Integer, default=0)
    comment_count = db.Column(db.Integer, default=0)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    business = db.relationship(
        "Business",
        backref=db.backref("posts", lazy=True, cascade="all, delete-orphan"))
    author = db.relationship(
        "User",
        backref=db.backref("posts", lazy=True, cascade="all, delete-orphan"))
    likes = db.relationship("PostLike", backref="post", lazy=True,
                            cascade="all, delete-orphan")
    comments = db.relationship("PostComment", backref="post", lazy=True,
                               cascade="all, delete-orphan")

    def to_dict(self, liked_by_me: bool = False) -> dict:
        return {
            "id": self.id,
            "business_id": self.business_id,
            "business_name": self.business.name if getattr(self, "business", None) else None,
            "user_id": self.user_id,
            "author_name": self.author.name if getattr(self, "author", None) else None,
            "caption": self.caption,
            "image": self.image,
            "like_count": self.like_count,
            "comment_count": self.comment_count,
            "liked_by_me": liked_by_me,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class PostLike(db.Model):
    __tablename__ = "post_likes"

    id = db.Column(db.Integer, primary_key=True)
    post_id = db.Column(db.Integer, db.ForeignKey("posts.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    __table_args__ = (
        db.UniqueConstraint("post_id", "user_id", name="uq_post_user_like"),
    )


class PostComment(db.Model):
    __tablename__ = "post_comments"

    id = db.Column(db.Integer, primary_key=True)
    post_id = db.Column(db.Integer, db.ForeignKey("posts.id"), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=False)
    text = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    commenter = db.relationship(
        "User",
        backref=db.backref("post_comments", lazy=True, cascade="all, delete-orphan"))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "post_id": self.post_id,
            "user_id": self.user_id,
            "user_name": self.commenter.name if getattr(self, "commenter", None) else None,
            "text": self.text,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
