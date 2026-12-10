"""Simple recommendations: top-rated, most-saved, related, personalized."""
from models.business import Business
from models.favorite import Favorite
from models.review import Review


def get_top_rated(limit: int = 6):
    return (Business.query.filter_by(is_approved=True)
            .order_by(Business.avg_rating.desc(),
                      Business.total_reviews.desc())
            .limit(limit).all())


def get_most_favorited(limit: int = 6):
    return (Business.query.filter_by(is_approved=True)
            .order_by(Business.total_favorites.desc())
            .limit(limit).all())


def get_related(business_id: int, limit: int = 5):
    base = Business.query.get(business_id)
    if not base:
        return []
    return (Business.query
            .filter(Business.id != business_id,
                    Business.category == base.category,
                    Business.is_approved.is_(True))
            .order_by(Business.avg_rating.desc())
            .limit(limit).all())


def get_personalized(user_id: int, limit: int = 6):
    """Recommend spots in categories the user already favorites/reviews highly."""
    fav_cats = (
        Business.query
        .join(Favorite, Favorite.business_id == Business.id)
        .filter(Favorite.user_id == user_id)
        .with_entities(Business.category).distinct().all()
    )
    good_cats = (
        Business.query
        .join(Review, Review.business_id == Business.id)
        .filter(Review.user_id == user_id, Review.rating >= 4)
        .with_entities(Business.category).distinct().all()
    )
    cats = {c[0] for c in (fav_cats + good_cats) if c[0]}
    fav_ids = {f.business_id for f in
               Favorite.query.filter_by(user_id=user_id).all()}
    if not cats:
        query = Business.query.filter_by(is_approved=True)
    else:
        query = Business.query.filter(Business.category.in_(cats),
                                      Business.is_approved.is_(True))
    if fav_ids:
        query = query.filter(~Business.id.in_(fav_ids))
    return (query.order_by(Business.avg_rating.desc(),
                           Business.total_reviews.desc())
            .limit(limit).all())
