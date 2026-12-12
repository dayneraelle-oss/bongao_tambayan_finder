"""Auth use-cases. Routes handle HTTP/JWT, this handles DB rules."""
from datetime import datetime
from time import time

from flask import current_app
from flask_jwt_extended import create_access_token, create_refresh_token, decode_token

from database.connection import db
from models.auth_token import AuthToken
from models.token_blocklist import TokenBlocklist
from models.user import User
from services import mail_service
from utils.validator import validate_register, validate_login


def _token_if_local(payload: dict, token: str, sent: bool) -> dict:
    # Only ever expose the token over the API when an operator has explicitly
    # opted in via ALLOW_DEV_TOKENS. Never leak reset/verify tokens in
    # production, otherwise an unauthenticated caller could take over accounts.
    if not sent:
        if current_app.config.get("ALLOW_DEV_TOKENS"):
            payload["dev_token"] = token
            current_app.logger.info("Email delivery unavailable; dev token issued")
        else:
            current_app.logger.warning(
                "Email delivery unavailable and ALLOW_DEV_TOKENS is off; "
                "token not disclosed")
    return payload


def register(data: dict):
    err = validate_register(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    if User.query.filter_by(email=data["email"].strip().lower()).first():
        return {"status": "error", "message": "Email already registered.",
                "data": None}, 409
    user = User(name=data["name"].strip(),
                email=data["email"].strip().lower(),
                role=(data.get("role") or "user"),
                email_verified=False)
    user.set_password(data["password"])
    db.session.add(user)
    db.session.commit()
    return {"status": "success",
            "message": "Account created. You can log in now.",
            "data": {"user": user.to_dict()}}, 201


def login(data: dict):
    err = validate_login(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    # JWT iat only has second precision. Record when credentials were checked
    # so an immediate login after a password reset can start a valid session.
    session_started_at = time()
    user = User.query.filter_by(email=data["email"].strip().lower()).first()
    if not user or not user.check_password(data["password"]):
        return {"status": "error", "message": "Invalid email or password.",
                "data": None}, 401
    claims = {"session_started_at": session_started_at}
    token = create_access_token(identity=str(user.id), additional_claims=claims)
    refresh_token = create_refresh_token(identity=str(user.id), additional_claims=claims)
    return {"status": "success", "message": "Logged in.",
            "data": {"user": user.to_dict(), "token": token,
                     "refresh_token": refresh_token}}, 200


def refresh(user_id: str, claims: dict):
    session_started_at = claims.get("session_started_at", claims["iat"])
    return {"status": "success", "message": "Token refreshed.",
            "data": {"token": create_access_token(
                identity=str(user_id),
                additional_claims={"session_started_at": session_started_at})}}, 200


def logout(claims: dict, refresh_token: str | None = None):
    user_id = int(claims.get("sub")) if claims.get("sub") else None
    TokenBlocklist.add(claims, user_id)
    if refresh_token:
        try:
            refresh_claims = decode_token(refresh_token)
        except Exception:
            refresh_claims = None
        if refresh_claims:
            TokenBlocklist.add(refresh_claims, user_id)
    return {"status": "success", "message": "Logged out.", "data": None}, 200


def get_profile(user_id: int):
    user = User.query.get(user_id)
    if not user:
        return {"status": "error", "message": "User not found.",
                "data": None}, 404
    return {"status": "success", "message": "OK",
            "data": user.to_dict()}, 200


def forgot_password(data: dict):
    email = (data.get("email") or "").strip().lower()
    user = User.query.filter_by(email=email).first()
    payload = {}
    smtp = mail_service.is_configured()
    base_url = mail_service.reset_base_url() if smtp else None
    if smtp and not base_url:
        current_app.logger.error("Password reset email requires a public HTTPS PUBLIC_BASE_URL.")
    if user and (base_url or current_app.config.get("ALLOW_DEV_TOKENS")):
        token = AuthToken.issue(user.id, "reset", hours=1)
        sent = bool(base_url and mail_service.send_mail(
            user.email, "Reset your password", mail_service.reset_body(token, base_url)))
        _token_if_local(payload, token, sent)
    return {"status": "success",
            "message": "If the account exists, a reset link was sent.",
            "data": payload}, 200


def reset_password(data: dict):
    password = data.get("password")
    if not isinstance(password, str) or len(password) < 6:
        return {"status": "error",
                "message": "Password must be at least 6 characters.",
                "data": None}, 400
    if len(password) > 128:
        return {"status": "error",
                "message": "Password must be 128 characters or fewer.",
                "data": None}, 400
    row = AuthToken.consume((data.get("token") or "").strip(), "reset")
    if not row:
        return {"status": "error",
                "message": "Invalid or expired reset link.",
                "data": None}, 400
    user = User.query.get(row.user_id)
    if not user:
        return {"status": "error", "message": "Account not found.",
                "data": None}, 400
    user.set_password(password)
    # Invalidate every previously issued access/refresh token for this account.
    user.token_invalid_before = datetime.utcnow()
    db.session.commit()
    return {"status": "success",
            "message": "Password reset. You can log in now.",
            "data": None}, 200
