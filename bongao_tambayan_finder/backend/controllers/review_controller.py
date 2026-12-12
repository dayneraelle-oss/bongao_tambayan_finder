"""Review use-cases; keeps Business.avg_rating in sync."""
from datetime import datetime

from database.connection import db
from models.business import Business
from models.notification import Notification
from models.review import Review
from models.user import User
from services import business_service
from utils.validator import validate_review


def add_or_update_review(business_id: int, user_id: int, data: dict):
    b = Business.query.get(business_id)
    if not b or not b.is_approved:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    err = validate_review(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    review = Review.query.filter_by(business_id=business_id,
                                    user_id=user_id).first()
    if review:
        review.rating = int(data["rating"])
        review.comment = data.get("comment", review.comment)
        msg, code = "Review updated.", 200
    else:
        review = Review(business_id=business_id, user_id=user_id,
                        rating=int(data["rating"]),
                        comment=data.get("comment", ""))
        db.session.add(review)
        msg, code = "Review added.", 201
    db.session.commit()
    business_service.recalc_rating(business_id)
    business = Business.query.get(business_id)
    if business and business.owner_id and business.owner_id != user_id:
        Notification.create(
            business.owner_id, "review", f"Review on {business.name}",
            f"A customer left a {review.rating}-star review.",
            f"/business/{business_id}")
    return {"status": "success", "message": msg,
            "data": review.to_dict()}, code


def list_reviews(business_id: int, user_id: int | None = None):
    b = Business.query.get(business_id)
    viewer = None
    if b and not b.is_approved and user_id is not None:
        viewer = db.session.get(User, user_id)
    if not b or (not b.is_approved and not (
            viewer and (viewer.id == b.owner_id or viewer.role == "admin"))):
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    items = (Review.query.filter_by(business_id=business_id)
             .order_by(Review.created_at.desc()).all())
    return {"status": "success", "message": "OK",
            "data": [r.to_dict() for r in items]}, 200


def delete_review(review_id: int, user_id: int, is_admin: bool = False):
    review = Review.query.get(review_id)
    if not review:
        return {"status": "error", "message": "Review not found.",
                "data": None}, 404
    if not is_admin and review.user_id != user_id:
        return {"status": "error", "message": "Forbidden.",
                "data": None}, 403
    business_id = review.business_id
    db.session.delete(review)
    db.session.commit()
    business_service.recalc_rating(business_id)
    return {"status": "success", "message": "Review deleted.",
            "data": None}, 200


def reply_to_review(review_id: int, user_id: int, is_admin: bool, data: dict):
    review = Review.query.get(review_id)
    if not review:
        return {"status": "error", "message": "Review not found.",
                "data": None}, 404
    business = Business.query.get(review.business_id)
    if not business:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not is_admin and business.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.",
                "data": None}, 403
    reply = (data.get("reply") or "").strip()[:1000]
    review.owner_reply = reply
    review.owner_replied_at = datetime.utcnow() if reply else None
    db.session.commit()
    if reply and review.user_id != user_id:
        Notification.create(
            review.user_id, "reply", "Owner replied to your review",
            reply[:200], f"/business/{business.id}")
    return {"status": "success",
            "message": "Reply saved." if reply else "Reply removed.",
            "data": review.to_dict()}, 200
