"""Admin moderation use-cases: verify spots, moderate content, stats, backup."""
from sqlalchemy import func

from database.connection import db
from models.business import Business
from models.favorite import Favorite
from models.notification import Notification
from models.post import Post, PostComment
from models.review import Review
from models.user import User
from services import business_service


def stats() -> dict:
    total_businesses = Business.query.count()
    pending = Business.query.filter_by(is_approved=False).count()
    verified = Business.query.filter_by(is_verified=True).count()
    total_reviews = Review.query.count()
    avg_rating = db.session.query(func.avg(Review.rating)).scalar()
    return {
        "total_businesses": total_businesses,
        "pending_businesses": pending,
        "verified_businesses": verified,
        "total_users": User.query.count(),
        "total_owners": User.query.filter_by(role="owner").count(),
        "total_reviews": total_reviews,
        "total_posts": Post.query.count(),
        "total_comments": PostComment.query.count(),
        "total_favorites": Favorite.query.count(),
        "total_views": int(db.session.query(
            func.coalesce(func.sum(Business.view_count), 0)).scalar() or 0),
        "avg_rating": round(float(avg_rating or 0), 2),
    }


def list_businesses(status: str = "all"):
    query = Business.query
    if status == "pending":
        query = query.filter_by(is_approved=False)
    elif status == "approved":
        query = query.filter_by(is_approved=True)
    elif status == "verified":
        query = query.filter_by(is_verified=True)
    rows = query.order_by(Business.created_at.desc()).all()
    result = []
    for b in rows:
        item = b.to_dict()
        item["owner_name"] = b.owner.name if b.owner else None
        result.append(item)
    return result


def set_business_flags(business_id: int, data: dict):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if "is_approved" in data:
        b.is_approved = bool(data["is_approved"])
        if not b.is_approved:
            b.is_verified = False
    if "is_verified" in data:
        b.is_verified = bool(data["is_verified"])
        if b.is_verified:
            b.is_approved = True
    db.session.commit()
    if b.owner_id:
        if b.is_verified:
            Notification.create(b.owner_id, "approval", f"{b.name} verified",
                                "Your listing is now verified.", f"/business/{b.id}")
        elif b.is_approved:
            Notification.create(b.owner_id, "approval", f"{b.name} approved",
                                "Your listing is now live.", f"/business/{b.id}")
        else:
            Notification.create(b.owner_id, "approval", f"{b.name} needs attention",
                                "Your listing was unapproved.", f"/business/{b.id}")
    return {"status": "success", "message": "Listing updated.",
            "data": b.to_dict()}, 200


def list_reviews(limit: int = 100):
    rows = (Review.query.order_by(Review.created_at.desc())
            .limit(limit).all())
    result = []
    for r in rows:
        item = r.to_dict()
        item["business_name"] = r.business.name if r.business else None
        result.append(item)
    return result


def delete_review(review_id: int):
    review = Review.query.get(review_id)
    if not review:
        return {"status": "error", "message": "Review not found.",
                "data": None}, 404
    business_id = review.business_id
    db.session.delete(review)
    db.session.commit()
    business_service.recalc_rating(business_id)
    return {"status": "success", "message": "Review removed.",
            "data": None}, 200


def list_posts(limit: int = 100):
    rows = (Post.query.order_by(Post.created_at.desc())
            .limit(limit).all())
    result = []
    for p in rows:
        item = p.to_dict()
        item["business_name"] = p.business.name if p.business else None
        result.append(item)
    return result


def delete_post(post_id: int):
    from services.upload_service import delete_image
    from flask import current_app
    post = Post.query.get(post_id)
    if not post:
        return {"status": "error", "message": "Post not found.",
                "data": None}, 404
    delete_image(current_app.config.get("BASE_DIR", "."), post.image)
    db.session.delete(post)
    db.session.commit()
    return {"status": "success", "message": "Post removed.",
            "data": None}, 200


def list_comments(limit: int = 200):
    rows = (PostComment.query.order_by(PostComment.created_at.desc())
            .limit(limit).all())
    result = []
    for c in rows:
        item = c.to_dict()
        item["business_name"] = (
            c.post.business.name if c.post and c.post.business else None)
        item["post_caption"] = c.post.caption if c.post else None
        result.append(item)
    return result


def delete_comment(comment_id: int):
    comment = PostComment.query.get(comment_id)
    if not comment:
        return {"status": "error", "message": "Comment not found.",
                "data": None}, 404
    post_id = comment.post_id
    db.session.delete(comment)
    db.session.commit()
    post = Post.query.get(post_id)
    if post:
        post.comment_count = PostComment.query.filter_by(
            post_id=post_id).count()
        db.session.commit()
    return {"status": "success", "message": "Comment removed.",
            "data": None}, 200


def list_users():
    return [u.to_dict() for u in
            User.query.order_by(User.created_at.desc()).all()]


def set_user_role(user_id: int, role: str):
    if role not in ("user", "owner", "admin"):
        return {"status": "error", "message": "Invalid role.",
                "data": None}, 400
    user = User.query.get(user_id)
    if not user:
        return {"status": "error", "message": "User not found.",
                "data": None}, 404
    user.role = role
    db.session.commit()
    return {"status": "success", "message": "Role updated.",
            "data": user.to_dict()}, 200
