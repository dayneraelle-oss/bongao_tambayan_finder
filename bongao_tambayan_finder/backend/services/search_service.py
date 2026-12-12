"""Keyword / filter search for tambayan spots.

Flow: business_routes --query params--> search_service --> Business query.
"""
import math

from models.business import Business
from utils.constants import AMENITIES


def haversine_km(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    """Great-circle distance between two coordinates in kilometres."""
    radius = 6371.0088
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    d_phi = math.radians(lat2 - lat1)
    d_lambda = math.radians(lng2 - lng1)
    a = (math.sin(d_phi / 2) ** 2 +
         math.cos(phi1) * math.cos(phi2) * math.sin(d_lambda / 2) ** 2)
    a = min(1.0, max(0.0, a))
    return radius * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def with_distance(items, lat: float, lng: float, radius_km: float | None = None,
                  sort_by: str = "distance"):
    """Attach distances, drop coordinate-less/too-far spots, optionally sort."""
    results = []
    for business in items:
        if (business.latitude is None or business.longitude is None
                or not -90 <= business.latitude <= 90
                or not -180 <= business.longitude <= 180):
            continue
        distance = haversine_km(lat, lng, business.latitude, business.longitude)
        if radius_km and distance > radius_km:
            continue
        results.append((business, distance))
    if sort_by == "distance":
        results.sort(key=lambda pair: pair[1])
    return results


def search_businesses(q: str = "", category: str = "", barangay: str = "",
                      min_rating: float = 0, price_range: str = "",
                      amenities: str = "", verified_only: bool = False,
                      has_location: bool = False,
                      sort_by: str = "rating", page: int = 1, per_page: int = 10):
    query = Business.query.filter_by(is_approved=True)

    if q:
        like = f"%{q.strip()}%"
        query = query.filter(
            (Business.name.ilike(like)) |
            (Business.description.ilike(like)) |
            (Business.address.ilike(like))
        )
    if category:
        query = query.filter(Business.category == category)
    if barangay:
        query = query.filter(Business.barangay.ilike(f"%{barangay}%"))
    try:
        min_rating_val = float(min_rating or 0)
    except (TypeError, ValueError):
        min_rating_val = 0
    if min_rating_val:
        query = query.filter(Business.avg_rating >= min_rating_val)
    if price_range:
        query = query.filter(Business.price_range == price_range)
    if amenities:
        keys = [k.strip() for k in str(amenities).split(",") if k.strip()]
        for key in keys:
            query = query.filter(Business.amenities.ilike(f'%"{key}"%'))
    if verified_only:
        query = query.filter(Business.is_verified.is_(True))
    if has_location:
        query = query.filter(Business.latitude.between(-90, 90),
                             Business.longitude.between(-180, 180))

    if sort_by == "newest":
        query = query.order_by(Business.created_at.desc())
    elif sort_by == "favorites":
        query = query.order_by(Business.total_favorites.desc())
    elif sort_by == "name":
        query = query.order_by(Business.name.asc())
    else:  # rating
        query = query.order_by(Business.avg_rating.desc(),
                               Business.total_reviews.desc())
    return query.order_by(Business.id.asc())


def list_categories():
    rows = (Business.query
            .with_entities(Business.category)
            .distinct().all())
    return sorted([r[0] for r in rows if r[0]])


def list_barangays():
    rows = (Business.query
            .with_entities(Business.barangay)
            .distinct().all())
    return sorted([r[0] for r in rows if r[0]])


def list_amenities():
    return AMENITIES
