"""Business endpoints + search + recommendations.

GET    /api/businesses            list (paginated)
GET    /api/businesses/search     ?q=&category=&barangay=&min_rating=&price_range=&sort_by=
GET    /api/businesses/categories
GET    /api/businesses/recommended?user_id=
GET    /api/businesses/<id>       detail (products + reviews)
POST   /api/businesses            (auth, multipart for image)
PUT    /api/businesses/<id>       (auth owner/admin)
DELETE /api/businesses/<id>       (auth owner/admin)
POST   /api/businesses/<id>/photos       (auth owner/admin, multipart photos[])
PATCH/DELETE /api/businesses/<id>/photos/<index> (auth owner/admin)
GET    /api/businesses/<id>/related
"""
import os
from datetime import datetime

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import business_controller
from models.user import User
from services import recommendation_service, search_service
from utils.helper import optional_user_id, paginate_items, paginate_query
from utils.opening_hours import BONGAO_TIME, open_status
from utils.validator import validate_coordinates

business_bp = Blueprint("business", __name__, url_prefix="/api/businesses")


def _base_dir() -> str:
    return current_app.config.get("BASE_DIR", os.getcwd())


def _admin_flag(user_id) -> bool:
    if user_id is None:
        return False
    try:
        user_id = int(user_id)
    except (TypeError, ValueError):
        pass
    u = User.query.get(user_id)
    return bool(u and u.role == "admin")


def _form_or_json() -> dict:
    if request.form:
        return dict(request.form)
    return request.get_json(silent=True) or {}


@business_bp.get("")
def list_all():
    page = request.args.get("page", 1)
    per_page = request.args.get("per_page", 10)
    body, code = business_controller.list_businesses(page, per_page)
    return jsonify(body), code


@business_bp.get("/search")
def search():
    sort_by = request.args.get("sort_by", "rating")
    query = search_service.search_businesses(
        q=request.args.get("q", ""),
        category=request.args.get("category", ""),
        barangay=request.args.get("barangay", ""),
        min_rating=request.args.get("min_rating", 0),
        price_range=request.args.get("price_range", ""),
        amenities=request.args.get("amenities", ""),
        verified_only=request.args.get("verified_only", "").lower() in ("1", "true", "yes"),
        has_location=request.args.get("has_location", "").lower() in ("1", "true", "yes"),
        sort_by=sort_by,
    )

    lat = request.args.get("lat") or None
    lng = request.args.get("lng") or None
    error = validate_coordinates(lat, lng)
    if error:
        return jsonify(status="error", message=error, data=None), 400

    paging = (request.args.get("page", 1), request.args.get("per_page", 10))
    now = datetime.now(BONGAO_TIME)
    open_only = request.args.get("open_now", "").lower() in ("1", "true", "yes")
    nearby = lat is not None and lng is not None
    if nearby or open_only:
        rows = query.all()
        if open_only:
            rows = [b for b in rows if open_status(b.hours_list, now) is True]
        if nearby:
            pairs = search_service.with_distance(rows, float(lat), float(lng),
                                                 request.args.get("radius_km", type=float), sort_by)
            page = paginate_items(pairs, *paging)
            page["items"] = [dict(b.to_dict(now=now), distance_km=round(distance, 2))
                             for b, distance in page["items"]]
        else:
            page = paginate_items(rows, *paging)
            page["items"] = [b.to_dict(now=now) for b in page["items"]]
    else:
        page = paginate_query(query, *paging)
        page["items"] = [b.to_dict(now=now) for b in page["items"]]
    return jsonify({"status": "success", "message": "OK", "data": page}), 200


@business_bp.get("/categories")
def categories():
    return jsonify({"status": "success", "message": "OK", "data": {
        "categories": search_service.list_categories(),
        "barangays": search_service.list_barangays(),
        "amenities": search_service.list_amenities(),
    }}), 200


@business_bp.get("/amenities")
def amenities():
    return jsonify({"status": "success", "message": "OK",
                    "data": search_service.list_amenities()}), 200


@business_bp.get("/recommended")
def recommended():
    """?user_id= (optional) -> personalized, else top-rated + most-saved."""
    user_id = request.args.get("user_id", type=int)
    if user_id:
        spots = recommendation_service.get_personalized(user_id)
    else:
        spots = recommendation_service.get_top_rated()
    return jsonify({"status": "success", "message": "OK", "data": {
        "top_rated": [b.to_dict() for b in
                      recommendation_service.get_top_rated()],
        "most_favorited": [b.to_dict() for b in
                           recommendation_service.get_most_favorited()],
        "personalized": [b.to_dict() for b in spots],
    }}), 200


@business_bp.get("/mine")
@jwt_required()
def mine():
    from services import business_service
    uid = int(get_jwt_identity())
    spots = business_service.get_owner_businesses(uid)
    return jsonify({"status": "success", "message": "OK",
                    "data": [b.to_dict() for b in spots]}), 200


@business_bp.get("/<int:business_id>")
def detail(business_id: int):
    body, code = business_controller.get_business(business_id, optional_user_id())
    return jsonify(body), code


@business_bp.get("/<int:business_id>/related")
def related(business_id: int):
    spots = recommendation_service.get_related(business_id)
    return jsonify({"status": "success", "message": "OK",
                    "data": [b.to_dict() for b in spots]}), 200


@business_bp.post("")
@jwt_required()
def create():
    uid = int(get_jwt_identity())
    user = User.query.get(uid)
    if not user or user.role not in ("owner", "admin"):
        return jsonify({"status": "error",
                        "message": "Owner account required to create a business.",
                        "data": None}), 403
    body, code = business_controller.create_business(
        _form_or_json(), uid,
        request.files.get("image"), _base_dir(),
        approved=user.role == "admin" or current_app.config["AUTO_APPROVE_BUSINESSES"])
    return jsonify(body), code


@business_bp.put("/<int:business_id>")
@jwt_required()
def update(business_id: int):
    uid = int(get_jwt_identity())
    body, code = business_controller.update_business(
        business_id, _form_or_json(), uid, _admin_flag(uid),
        request.files.get("image"), _base_dir())
    return jsonify(body), code


@business_bp.post("/<int:business_id>/photos")
@jwt_required()
def add_photos(business_id: int):
    uid = int(get_jwt_identity())
    body, code = business_controller.add_photos(
        business_id, request.files.getlist("photos"), _form_or_json(),
        uid, _admin_flag(uid), _base_dir())
    return jsonify(body), code


@business_bp.route("/<int:business_id>/photos/<int:index>", methods=["PATCH", "DELETE"])
@jwt_required()
def change_photo(business_id: int, index: int):
    uid = int(get_jwt_identity())
    body, code = business_controller.change_photo(
        business_id, index, uid, _admin_flag(uid), _base_dir(),
        expected_url=request.args.get("expected_url"),
        data=_form_or_json() if request.method == "PATCH" else None,
        image_file=request.files.get("image"))
    return jsonify(body), code


@business_bp.delete("/<int:business_id>")
@jwt_required()
def delete(business_id: int):
    uid = int(get_jwt_identity())
    body, code = business_controller.delete_business(
        business_id, uid, _admin_flag(uid), _base_dir())
    return jsonify(body), code
