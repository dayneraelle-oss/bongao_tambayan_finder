"""Seller-post feed endpoints.

GET    /api/feed                          newest posts (paginated)
GET    /api/businesses/<bid>/posts        posts of one spot
POST   /api/businesses/<bid>/posts        owner publishes (auth, multipart photo)
PATCH/DELETE /api/posts/<pid>             author/admin (auth)
POST   /api/posts/<pid>/like              toggle like (auth)
GET    /api/posts/<pid>/comments          list comments
POST   /api/posts/<pid>/comments          add comment (auth)
DELETE /api/post-comments/<cid>           author/admin (auth)
"""
import os

from flask import Blueprint, current_app, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import post_controller
from models.user import User
from utils.helper import optional_user_id

post_bp = Blueprint("post", __name__)


def _base_dir() -> str:
    return current_app.config.get("BASE_DIR", os.getcwd())


def _admin_flag(user_id) -> bool:
    try:
        user_id = int(user_id)
    except (TypeError, ValueError):
        pass
    u = User.query.get(user_id)
    return bool(u and u.role == "admin")


def _optional_user_id():
    return optional_user_id()


@post_bp.get("/api/feed")
def feed():
    body, code = post_controller.feed(request.args.get("page", 1),
                                      request.args.get("per_page", 10),
                                      _optional_user_id())
    return jsonify(body), code


@post_bp.get("/api/businesses/<int:business_id>/posts")
def for_business(business_id: int):
    body, code = post_controller.list_business_posts(
        business_id, _optional_user_id())
    return jsonify(body), code


@post_bp.post("/api/businesses/<int:business_id>/posts")
@jwt_required()
def create(business_id: int):
    uid = int(get_jwt_identity())
    data = dict(request.form) if request.form else (
        request.get_json(silent=True) or {})
    body, code = post_controller.create_post(
        business_id, uid, data, _admin_flag(uid),
        request.files.get("image"), _base_dir())
    return jsonify(body), code


@post_bp.patch("/api/posts/<int:post_id>")
@jwt_required()
def update(post_id: int):
    uid = int(get_jwt_identity())
    data = dict(request.form) if request.form else (request.get_json(silent=True) or {})
    body, code = post_controller.update_post(
        post_id, uid, data, _admin_flag(uid), request.files.get("image"), _base_dir())
    return jsonify(body), code


@post_bp.delete("/api/posts/<int:post_id>")
@jwt_required()
def delete(post_id: int):
    uid = int(get_jwt_identity())
    body, code = post_controller.delete_post(
        post_id, uid, _admin_flag(uid), _base_dir())
    return jsonify(body), code


@post_bp.post("/api/posts/<int:post_id>/like")
@jwt_required()
def like(post_id: int):
    body, code = post_controller.toggle_like(post_id,
                                             int(get_jwt_identity()))
    return jsonify(body), code


@post_bp.get("/api/posts/<int:post_id>/comments")
def comments(post_id: int):
    body, code = post_controller.list_comments(post_id)
    return jsonify(body), code


@post_bp.post("/api/posts/<int:post_id>/comments")
@jwt_required()
def add_comment(post_id: int):
    body, code = post_controller.add_comment(
        post_id, int(get_jwt_identity()),
        request.get_json(silent=True) or {})
    return jsonify(body), code


@post_bp.delete("/api/post-comments/<int:comment_id>")
@jwt_required()
def delete_comment(comment_id: int):
    uid = int(get_jwt_identity())
    u = User.query.get(uid)
    body, code = post_controller.delete_comment(
        comment_id, uid, bool(u and u.role == "admin"))
    return jsonify(body), code
