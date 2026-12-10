"""Favorite (bookmark) use-cases."""
from database.connection import db
from models.business import Business
from models.favorite import Favorite
from services import business_service


def toggle_favorite(business_id: int, user_id: int):
    b = Business.query.get(business_id)
    if not b or not b.is_approved:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    existing = Favorite.query.filter_by(business_id=business_id,
                                        user_id=user_id).first()
    if existing:
        db.session.delete(existing)
        db.session.commit()
        business_service.recalc_favorites(business_id)
        return {"status": "success", "message": "Removed from favorites.",
                "data": {"favorited": False}}, 200
    fav = Favorite(business_id=business_id, user_id=user_id)
    db.session.add(fav)
    db.session.commit()
    business_service.recalc_favorites(business_id)
    return {"status": "success", "message": "Added to favorites.",
            "data": {"favorited": True, "favorite": fav.to_dict()}}, 201


def list_favorites(user_id: int):
    items = (Favorite.query.filter_by(user_id=user_id)
             .order_by(Favorite.created_at.desc()).all())
    data = []
    for f in items:
        d = f.to_dict()
        if f.business:
            d["business"] = f.business.to_dict()
        data.append(d)
    return {"status": "success", "message": "OK", "data": data}, 200
