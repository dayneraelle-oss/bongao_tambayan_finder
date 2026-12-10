"""Business domain logic (used by business_controller)."""
from sqlalchemy import func

from database.connection import db
from models.business import Business
from models.review import Review
from models.favorite import Favorite


def get_business_detail(business_id: int) -> Business | None:
    return Business.query.get(business_id)


def get_owner_businesses(owner_id: int):
    return Business.query.filter_by(owner_id=owner_id).order_by(
        Business.created_at.desc()).all()


def recalc_rating(business_id: int) -> Business | None:
    """Recompute avg_rating / total_reviews after a review change."""
    business = Business.query.get(business_id)
    if not business:
        return None
    avg, count = db.session.query(
        func.avg(Review.rating), func.count(Review.id)
    ).filter(Review.business_id == business_id).first()
    business.avg_rating = float(avg or 0)
    business.total_reviews = int(count or 0)
    db.session.commit()
    return business


def recalc_favorites(business_id: int) -> Business | None:
    business = Business.query.get(business_id)
    if not business:
        return None
    business.total_favorites = Favorite.query.filter_by(
        business_id=business_id).count()
    db.session.commit()
    return business
