"""Favorite endpoints.

POST /api/businesses/<bid>/favorite   toggle (auth)
GET  /api/favorites                    my favorites (auth)
"""
from flask import Blueprint, jsonify
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import favorite_controller

favorite_bp = Blueprint("favorite", __name__)


@favorite_bp.post("/api/businesses/<int:business_id>/favorite")
@jwt_required()
def toggle(business_id: int):
    body, code = favorite_controller.toggle_favorite(
        business_id, int(get_jwt_identity()))
    return jsonify(body), code


@favorite_bp.get("/api/favorites")
@jwt_required()
def mine():
    body, code = favorite_controller.list_favorites(int(get_jwt_identity()))
    return jsonify(body), code
