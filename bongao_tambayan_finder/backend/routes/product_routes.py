"""Product endpoints nested under businesses + direct update/delete.

GET    /api/businesses/<bid>/products
POST   /api/businesses/<bid>/products   (auth owner/admin)
PUT    /api/products/<pid>              (auth owner/admin)
DELETE /api/products/<pid>              (auth owner/admin)
"""
import os

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import product_controller
from models.user import User

product_bp = Blueprint("product", __name__)


def _base_dir() -> str:
    return current_app.config.get("BASE_DIR", os.getcwd())


def _admin_flag(user_id) -> bool:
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


@product_bp.get("/api/businesses/<int:business_id>/products")
def list_for_business(business_id: int):
    from utils.helper import optional_user_id
    body, code = product_controller.list_products(business_id, optional_user_id())
    return jsonify(body), code


@product_bp.post("/api/businesses/<int:business_id>/products")
@jwt_required()
def create(business_id: int):
    uid = int(get_jwt_identity())
    body, code = product_controller.create_product(
        business_id, _form_or_json(), uid, _admin_flag(uid),
        request.files.get("image"), _base_dir())
    return jsonify(body), code


@product_bp.get("/api/products/<int:product_id>")
def detail(product_id: int):
    from utils.helper import optional_user_id
    body, code = product_controller.get_product(product_id, optional_user_id())
    return jsonify(body), code


@product_bp.put("/api/products/<int:product_id>")
@jwt_required()
def update(product_id: int):
    uid = int(get_jwt_identity())
    body, code = product_controller.update_product(
        product_id, _form_or_json(), uid, _admin_flag(uid),
        request.files.get("image"), _base_dir())
    return jsonify(body), code


@product_bp.delete("/api/products/<int:product_id>")
@jwt_required()
def delete(product_id: int):
    uid = int(get_jwt_identity())
    body, code = product_controller.delete_product(
        product_id, uid, _admin_flag(uid), _base_dir())
    return jsonify(body), code
