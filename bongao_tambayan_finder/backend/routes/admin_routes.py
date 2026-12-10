"""Admin moderation endpoints (JWT + admin role required).

GET    /api/admin/stats
GET    /api/admin/businesses?status=pending|approved|verified|all
PUT    /api/admin/businesses/<id>      {is_approved, is_verified}
GET    /api/admin/reviews
DELETE /api/admin/reviews/<id>
GET    /api/admin/posts
DELETE /api/admin/posts/<id>
GET    /api/admin/users
PUT    /api/admin/users/<id>           {role}
GET    /api/admin/comments
DELETE /api/admin/comments/<id>
GET    /api/admin/reports?status=open
GET    /api/admin/reports/<id>/history
PUT    /api/admin/reports/<id>         {status, note}
POST   /api/admin/reports/bulk         {ids: [], status, note}
GET    /api/admin/backup               download SQL backup
"""
from datetime import datetime
from functools import wraps
from io import BytesIO

from flask import Blueprint, current_app, jsonify, request, send_file
from flask_jwt_extended import get_jwt_identity, jwt_required

from backup import build_dump, database_url
from controllers import admin_controller, report_controller
from database.connection import db
from models.user import User

admin_bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def admin_required(fn):
    @wraps(fn)
    @jwt_required()
    def wrapper(*args, **kwargs):
        user = User.query.get(int(get_jwt_identity()))
        if not user or user.role != "admin":
            return jsonify({"status": "error",
                            "message": "Admin access required.",
                            "data": None}), 403
        return fn(*args, **kwargs)
    return wrapper


@admin_bp.get("/stats")
@admin_required
def stats():
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.stats()}), 200


@admin_bp.get("/businesses")
@admin_required
def businesses():
    status = request.args.get("status", "all")
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.list_businesses(status)}), 200


@admin_bp.put("/businesses/<int:business_id>")
@admin_required
def update_business(business_id: int):
    body, code = admin_controller.set_business_flags(
        business_id, request.get_json(silent=True) or {})
    return jsonify(body), code


@admin_bp.get("/reviews")
@admin_required
def reviews():
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.list_reviews()}), 200


@admin_bp.delete("/reviews/<int:review_id>")
@admin_required
def delete_review(review_id: int):
    body, code = admin_controller.delete_review(review_id)
    return jsonify(body), code


@admin_bp.get("/posts")
@admin_required
def posts():
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.list_posts()}), 200


@admin_bp.delete("/posts/<int:post_id>")
@admin_required
def delete_post(post_id: int):
    body, code = admin_controller.delete_post(post_id)
    return jsonify(body), code


@admin_bp.get("/comments")
@admin_required
def comments():
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.list_comments()}), 200


@admin_bp.delete("/comments/<int:comment_id>")
@admin_required
def delete_comment(comment_id: int):
    body, code = admin_controller.delete_comment(comment_id)
    return jsonify(body), code


@admin_bp.get("/reports")
@admin_required
def reports():
    status = request.args.get("status", "open")
    return jsonify({"status": "success", "message": "OK",
                    "data": report_controller.list_reports(status)}), 200


@admin_bp.put("/reports/<int:report_id>")
@admin_required
def update_report(report_id: int):
    data = request.get_json(silent=True) or {}
    body, code = report_controller.resolve_report(
        report_id, data.get("status", ""), int(get_jwt_identity()),
        data.get("note", ""))
    return jsonify(body), code


@admin_bp.get("/reports/<int:report_id>/history")
@admin_required
def report_history(report_id: int):
    body, code = report_controller.report_history(report_id)
    return jsonify(body), code


@admin_bp.post("/reports/bulk")
@admin_required
def bulk_reports():
    data = request.get_json(silent=True) or {}
    body, code = report_controller.bulk_resolve(
        data.get("ids") or [], data.get("status", ""),
        int(get_jwt_identity()), data.get("note", ""))
    return jsonify(body), code


@admin_bp.get("/users")
@admin_required
def users():
    return jsonify({"status": "success", "message": "OK",
                    "data": admin_controller.list_users()}), 200


@admin_bp.put("/users/<int:user_id>")
@admin_required
def update_user(user_id: int):
    role = (request.get_json(silent=True) or {}).get("role", "")
    body, code = admin_controller.set_user_role(user_id, role)
    return jsonify(body), code


@admin_bp.get("/backup")
@admin_required
def backup():
    try:
        url = current_app.config.get("SQLALCHEMY_DATABASE_URI") or database_url(
            current_app.config.get("BASE_DIR"))
        data = build_dump(url)
    except Exception:
        current_app.logger.exception("Database backup failed")
        return jsonify({"status": "error",
                        "message": "Database backup failed.",
                        "data": None}), 500
    stamp = datetime.utcnow().strftime("%Y%m%d-%H%M%S")
    return send_file(BytesIO(data), mimetype="application/sql",
                     as_attachment=True,
                     download_name=f"tambayan-backup-{stamp}.sql")
