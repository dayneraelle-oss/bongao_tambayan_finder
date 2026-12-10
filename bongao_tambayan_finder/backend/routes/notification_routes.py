"""In-app notification endpoints (JWT required)."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import notification_controller

notification_bp = Blueprint(
    "notification", __name__, url_prefix="/api/notifications")


@notification_bp.get("")
@jwt_required()
def list_all():
    unread = request.args.get("unread_only", "").lower() in ("1", "true", "yes")
    body, code = notification_controller.list_notifications(
        int(get_jwt_identity()), unread)
    return jsonify(body), code


@notification_bp.get("/unread-count")
@jwt_required()
def unread_count():
    body, code = notification_controller.unread_count(int(get_jwt_identity()))
    return jsonify(body), code


@notification_bp.post("/read-all")
@jwt_required()
def read_all():
    body, code = notification_controller.mark_all_read(int(get_jwt_identity()))
    return jsonify(body), code


@notification_bp.post("/<int:notification_id>/read")
@jwt_required()
def read(notification_id: int):
    body, code = notification_controller.mark_read(
        notification_id, int(get_jwt_identity()))
    return jsonify(body), code
