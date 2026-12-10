"""Auth endpoints: register, login, profile, verification and password reset."""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt, get_jwt_identity, jwt_required

from controllers import auth_controller
from utils.rate_limit import rate_limit

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@auth_bp.post("/register")
@rate_limit(60, 60, "register")
def register():
    body, code = auth_controller.register(request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/login")
@rate_limit(60, 60, "login")
def login():
    body, code = auth_controller.login(request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/firebase")
@rate_limit(60, 60, "firebase")
def firebase():
    body, code = auth_controller.firebase_login(
        request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/refresh")
@rate_limit(60, 60, "refresh")
@jwt_required(refresh=True)
def refresh():
    body, code = auth_controller.refresh(get_jwt_identity())
    return jsonify(body), code


@auth_bp.post("/logout")
@jwt_required()
def logout():
    body, code = auth_controller.logout(
        get_jwt(), (request.get_json(silent=True) or {}).get("refresh_token"))
    return jsonify(body), code


@auth_bp.get("/me")
@jwt_required()
def me():
    body, code = auth_controller.get_profile(int(get_jwt_identity()))
    return jsonify(body), code


@auth_bp.post("/verify-email")
@rate_limit(60, 60, "verify")
def verify_email():
    body, code = auth_controller.verify_email(request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/resend-verification")
@rate_limit(30, 60, "resend")
def resend_verification():
    body, code = auth_controller.resend_verification(
        request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/forgot-password")
@rate_limit(30, 60, "forgot")
def forgot_password():
    body, code = auth_controller.forgot_password(
        request.get_json(silent=True) or {})
    return jsonify(body), code


@auth_bp.post("/reset-password")
@rate_limit(60, 60, "reset")
def reset_password():
    body, code = auth_controller.reset_password(
        request.get_json(silent=True) or {})
    return jsonify(body), code
