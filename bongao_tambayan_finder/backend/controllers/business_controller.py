"""Business CRUD use-cases."""
import json

from database.connection import db
from models.business import Business
from models.favorite import Favorite
from models.review import Review
from services import business_service
from services.upload_service import save_image, delete_image
from utils.validator import parse_amenities, validate_business, validate_coordinates
from utils.opening_hours import normalize_hours


def _validate_hours(data):
    if 'hours' in data:
        try:
            data['hours'] = normalize_hours(data['hours'])
        except ValueError as exc:
            return 'Invalid weekly hours: ' + str(exc)


def _apply_fields(b: Business, data: dict) -> None:
    limits = {"name": 150, "category": 60, "barangay": 100, "municipality": 100,
              "address": 255, "contact": 50, "opening_hours": 120,
              "price_range": 20}
    for f in ("name", "category", "description", "barangay", "municipality",
              "address", "contact", "opening_hours", "price_range"):
        if f in data and data[f] is not None:
            value = data[f]
            if not isinstance(value, str):
                value = str(value)
            if f in limits:
                value = value[:limits[f]]
            setattr(b, f, value)
    for f in ("latitude", "longitude"):
        if f in data:
            setattr(b, f, None if data[f] in (None, "") else float(data[f]))
    if "amenities" in data:
        b.amenities = json.dumps(parse_amenities(data["amenities"]))
    if 'hours' in data:
        b.hours = json.dumps(data['hours'])
    for field in ("events", "promos"):
        if field not in data:
            continue
        value = data[field]
        if isinstance(value, str):
            try:
                value = json.loads(value)
            except (TypeError, ValueError):
                value = []
        if not isinstance(value, list):
            value = []
        cleaned = []
        for item in value:
            if isinstance(item, dict):
                cleaned.append({str(k): str(v)[:300] for k, v in item.items()
                                if v not in (None, "")})
        setattr(b, field, json.dumps(cleaned))


def create_business(data: dict, owner_id: int, image_file=None, base_dir: str = ".", approved: bool = False):
    err = validate_business(data) or validate_coordinates(data.get("latitude"), data.get("longitude"))
    err = err or _validate_hours(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    b = Business(owner_id=owner_id,
                 municipality=data.get("municipality") or "Bongao",
                 is_approved=approved,
                 is_verified=False)
    _apply_fields(b, data)
    if image_file and getattr(image_file, "filename", ""):
        try:
            b.image = save_image(image_file, base_dir, "business_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
    db.session.add(b)
    db.session.commit()
    msg = "Business published." if approved else "Business submitted for admin approval."
    return {"status": "success", "message": msg,
            "data": b.to_dict()}, 201


def list_businesses(page=1, per_page=10):
    from utils.helper import paginate_query
    result = paginate_query(
        Business.query.filter_by(is_approved=True)
        .order_by(Business.avg_rating.desc()), page, per_page)
    result["items"] = [b.to_dict() for b in result["items"]]
    return {"status": "success", "message": "OK", "data": result}, 200


def get_business(business_id: int, user_id: int | None = None):
    b = business_service.get_business_detail(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    is_admin = False
    if user_id is not None:
        from models.user import User
        u = User.query.get(user_id)
        is_admin = bool(u and u.role == "admin")
    if not b.is_approved and not is_admin and user_id != b.owner_id:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    # Count a visit unless the owner or admin is previewing the listing.
    if user_id != b.owner_id and not is_admin:
        b.view_count = (b.view_count or 0) + 1
        db.session.commit()
    data = b.to_dict(include_relations=True)
    data["is_favorited"] = False
    data["my_review"] = None
    if user_id is not None:
        fav = Favorite.query.filter_by(business_id=business_id,
                                       user_id=user_id).first()
        review = Review.query.filter_by(business_id=business_id,
                                        user_id=user_id).first()
        data["is_favorited"] = bool(fav)
        data["my_review"] = review.to_dict() if review else None
    return {"status": "success", "message": "OK", "data": data}, 200


def update_business(business_id: int, data: dict, user_id: int,
                    is_admin: bool = False, image_file=None, base_dir: str = "."):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not is_admin and b.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.",
                "data": None}, 403
    merged = {**b.to_dict(), **data}
    err = validate_business(merged) or _validate_hours(data)
    if not err and ("latitude" in data or "longitude" in data):
        err = validate_coordinates(merged["latitude"], merged["longitude"])
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    _apply_fields(b, data)
    old_image = b.image
    if image_file and getattr(image_file, "filename", ""):
        try:
            b.image = save_image(image_file, base_dir, "business_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
    elif data.get("remove_image") is True:
        b.image = None
    db.session.commit()
    if old_image != b.image:
        delete_image(base_dir, old_image)
    return {"status": "success", "message": "Business updated.",
            "data": b.to_dict()}, 200


PHOTO_KINDS = {"spot", "menu", "food"}


def _owned_business(business_id: int, user_id: int, is_admin: bool):
    b = Business.query.get(business_id)
    if not b:
        return None, ({"status": "error", "message": "Business not found.",
                       "data": None}, 404)
    if not is_admin and b.owner_id != user_id:
        return None, ({"status": "error", "message": "Forbidden.",
                       "data": None}, 403)
    return b, None


def add_photos(business_id: int, files: list, data: dict, user_id: int,
               is_admin: bool = False, base_dir: str = "."):
    b, error = _owned_business(business_id, user_id, is_admin)
    if error:
        return error
    files = [f for f in files if getattr(f, "filename", "")]
    if not files:
        return {"status": "error", "message": "Select at least one photo.",
                "data": None}, 400
    kind = (data.get("kind") or "spot").strip().lower()
    if kind not in PHOTO_KINDS:
        return {"status": "error",
                "message": "Photo type must be spot, menu or food.",
                "data": None}, 400
    caption = (data.get("caption") or "").strip()[:120]
    photos = b.photo_list
    saved = []
    for file in files[:12]:
        try:
            saved.append({"url": save_image(file, base_dir, "business_photos"),
                          "kind": kind, "caption": caption})
        except ValueError as e:
            for item in saved:
                delete_image(base_dir, item["url"])
            return {"status": "error", "message": str(e), "data": None}, 400
    photos.extend(saved)
    b.photos = json.dumps(photos)
    db.session.commit()
    return {"status": "success",
            "message": f"{len(saved)} photo(s) added to the {kind} gallery.",
            "data": b.to_dict()}, 201


def change_photo(business_id: int, index: int, user_id: int,
                 is_admin: bool = False, base_dir: str = ".", *,
                 expected_url=None, data=None, image_file=None):
    b, error = _owned_business(business_id, user_id, is_admin)
    if error:
        return error
    photos = b.photo_list
    if index < 0 or index >= len(photos):
        return {"status": "error", "message": "Photo not found.",
                "data": None}, 404
    photo = photos[index]
    old_url = photo.get("url")
    if expected_url is not None and old_url != expected_url:
        return {"status": "error", "message": "The gallery changed. Reload and try again.",
                "data": None}, 409
    if data is None:
        photos.pop(index)
        message = "Photo removed."
    else:
        if "kind" in data:
            kind = str(data["kind"]).strip().lower()
            if kind not in PHOTO_KINDS:
                return {"status": "error", "message": "Photo type must be spot, menu or food.",
                        "data": None}, 400
            photo["kind"] = kind
        if "caption" in data:
            photo["caption"] = str(data["caption"] or "").strip()[:120]
        if getattr(image_file, "filename", ""):
            try:
                photo["url"] = save_image(image_file, base_dir, "business_photos")
            except ValueError as e:
                return {"status": "error", "message": str(e), "data": None}, 400
        message = "Photo updated."
    b.photos = json.dumps(photos)
    db.session.commit()
    if data is None or photo.get("url") != old_url:
        delete_image(base_dir, old_url)
    return {"status": "success", "message": message,
            "data": b.to_dict()}, 200


def delete_business(business_id: int, user_id: int, is_admin: bool = False,
                    base_dir: str = "."):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not is_admin and b.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.",
                "data": None}, 403
    delete_image(base_dir, b.image)
    for photo in b.photo_list:
        delete_image(base_dir, photo.get("url"))
    db.session.delete(b)
    db.session.commit()
    return {"status": "success", "message": "Business deleted.",
            "data": None}, 200
