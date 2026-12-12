"""Review endpoints.

GET    /api/businesses/<bid>/reviews
POST   /api/businesses/<bid>/reviews   (auth)
DELETE /api/reviews/<rid>              (auth owner/admin)
"""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import review_controller
from models.user import User
from utils.helper import optional_user_id

review_bp = Blueprint("review", __name__)


@review_bp.get("/api/businesses/<int:business_id>/reviews")
def list_for_business(business_id: int):
    body, code = review_controller.list_reviews(business_id, optional_user_id())
    return jsonify(body), code


@review_bp.post("/api/businesses/<int:business_id>/reviews")
@jwt_required()
def add(business_id: int):
    body, code = review_controller.add_or_update_review(
        business_id, int(get_jwt_identity()),
        request.get_json(silent=True) or {})
    return jsonify(body), code


@review_bp.put("/api/reviews/<int:review_id>/reply")
@jwt_required()
def reply(review_id: int):
    uid = int(get_jwt_identity())
    u = User.query.get(uid)
    is_admin = bool(u and u.role == "admin")
    body, code = review_controller.reply_to_review(
        review_id, uid, is_admin, request.get_json(silent=True) or {})
    return jsonify(body), code


@review_bp.delete("/api/reviews/<int:review_id>")
@jwt_required()
def delete(review_id: int):
    uid = int(get_jwt_identity())
    u = User.query.get(uid)
    is_admin = bool(u and u.role == "admin")
    body, code = review_controller.delete_review(review_id, uid, is_admin)
    return jsonify(body), code
