"""Business (tambayan spot) model."""
import json
from datetime import datetime

from database.connection import db
from utils.opening_hours import open_status


def _json_list(value) -> list:
    try:
        value = json.loads(value or "[]")
        return value if isinstance(value, list) else []
    except (TypeError, ValueError):
        return []


class Business(db.Model):
    __tablename__ = "businesses"

    id = db.Column(db.Integer, primary_key=True)
    owner_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    name = db.Column(db.String(150), nullable=False, index=True)
    category = db.Column(db.String(60), nullable=False, index=True)
    # e.g. cafe, restaurant, carinderia, beach, park, milk-tea, bakeshop
    description = db.Column(db.Text, default="")
    barangay = db.Column(db.String(100), default="", index=True)
    municipality = db.Column(db.String(100), default="Bongao")
    address = db.Column(db.String(255), default="")
    contact = db.Column(db.String(50), default="")
    opening_hours = db.Column(db.String(120), default="")
    price_range = db.Column(db.String(20), default="₱")  # ₱ | ₱₱ | ₱₱₱
    latitude = db.Column(db.Float, nullable=True)
    longitude = db.Column(db.Float, nullable=True)
    image = db.Column(db.String(255), nullable=True)
    photos = db.Column(db.Text, default="[]")  # [{url, kind, caption}]
    hours = db.Column(db.Text, default="[]")  # [{day, open, close, closed}]
    events = db.Column(db.Text, default="[]")  # [{title, date, description}]
    promos = db.Column(db.Text, default="[]")  # [{title, detail, expires}]
    amenities = db.Column(db.Text, default="[]")
    avg_rating = db.Column(db.Float, default=0.0)
    total_reviews = db.Column(db.Integer, default=0)
    total_favorites = db.Column(db.Integer, default=0)
    view_count = db.Column(db.Integer, default=0)
    is_verified = db.Column(db.Boolean, default=False)
    is_approved = db.Column(db.Boolean, default=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    products = db.relationship("Product", backref="business", lazy=True,
                               cascade="all, delete-orphan")
    reviews = db.relationship("Review", backref="business", lazy=True,
                              cascade="all, delete-orphan")
    favorites = db.relationship("Favorite", backref="business", lazy=True,
                                cascade="all, delete-orphan")

    @property
    def amenity_keys(self) -> list[str]:
        from utils.validator import parse_amenities
        return parse_amenities(self.amenities)

    @property
    def photo_list(self) -> list[dict]:
        return _json_list(self.photos)

    @property
    def hours_list(self) -> list[dict]:
        return _json_list(self.hours)

    @property
    def event_list(self) -> list[dict]:
        return _json_list(self.events)

    @property
    def promo_list(self) -> list[dict]:
        return _json_list(self.promos)

    def to_dict(self, include_relations: bool = False, now=None) -> dict:
        data = {
            "id": self.id,
            "owner_id": self.owner_id,
            "name": self.name,
            "category": self.category,
            "description": self.description,
            "barangay": self.barangay,
            "municipality": self.municipality,
            "address": self.address,
            "contact": self.contact,
            "opening_hours": self.opening_hours,
            "price_range": self.price_range,
            "latitude": self.latitude,
            "longitude": self.longitude,
            "image": self.image,
            "photos": self.photo_list,
            "hours": self.hours_list,
            "is_open_now": open_status(self.hours_list, now),
            "events": self.event_list,
            "promos": self.promo_list,
            "amenities": self.amenity_keys,
            "avg_rating": round(self.avg_rating or 0, 2),
            "total_reviews": self.total_reviews,
            "total_favorites": self.total_favorites,
            "view_count": self.view_count or 0,
            "is_verified": bool(self.is_verified),
            "is_approved": bool(self.is_approved),
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        if include_relations:
            data["products"] = [p.to_dict() for p in self.products]
            data["reviews"] = [r.to_dict() for r in self.reviews]
        return data
