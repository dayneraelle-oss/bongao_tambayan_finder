"""Auth use-cases. Routes handle HTTP/JWT, this handles DB rules."""
import secrets
from datetime import datetime

from flask import current_app
from flask_jwt_extended import create_access_token, create_refresh_token, decode_token

from database.connection import db
from models.auth_token import AuthToken
from models.token_blocklist import TokenBlocklist
from models.user import User
from services import firebase_service, mail_service
from utils.validator import validate_register, validate_login, is_valid_email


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
    verify_token = AuthToken.issue(user.id, "verify")
    sent = mail_service.send_mail(
        user.email, "Verify your email", mail_service.verification_body(verify_token))
    payload = {"user": user.to_dict()}
    _token_if_local(payload, verify_token, sent)
    return {"status": "success",
            "message": "Registered. Check your email to verify your account, then log in.",
            "data": payload}, 201


def login(data: dict):
    err = validate_login(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    user = User.query.filter_by(email=data["email"].strip().lower()).first()
    if not user or not user.check_password(data["password"]):
        return {"status": "error", "message": "Invalid email or password.",
                "data": None}, 401
    if not user.email_verified:
        return {"status": "error",
                "message": "Please verify your email before logging in.",
                "data": {"email": user.email, "requires_verification": True}}, 403
    token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))
    return {"status": "success", "message": "Logged in.",
            "data": {"user": user.to_dict(), "token": token,
                     "refresh_token": refresh_token}}, 200


def firebase_login(data: dict):
    """Exchange a verified Firebase ID token for the app's own JWT."""
    try:
        claims = firebase_service.verify_id_token(
            (data.get("id_token") or "").strip())
    except firebase_service.FirebaseAuthError as exc:
        message = str(exc)
        code = 503 if "not configured" in message.lower() else 401
        return {"status": "error", "message": message, "data": None}, code

    uid = str(claims.get("user_id") or claims.get("sub"))
    email = (claims.get("email") or "").strip().lower()
    if not is_valid_email(email):
        return {"status": "error",
                "message": "Firebase account has no usable email.",
                "data": None}, 400

    # Never trust an unverified email: linking by email or issuing tokens for an
    # unverified address lets an attacker hijack an existing local account by
    # registering the victim's (still unverified) address in Firebase.
    if claims.get("email_verified") is not True:
        return {"status": "error",
                "message": "Please verify your email before logging in.",
                "data": {"email": email, "requires_verification": True}}, 403

    role = data.get("role")
    if role not in ("user", "owner"):
        role = None

    user = User.query.filter_by(firebase_uid=uid).first()
    if not user:
        user = User.query.filter_by(email=email).first()
        if user:
            if user.firebase_uid and user.firebase_uid != uid:
                return {"status": "error",
                        "message": "This email is linked to another login.",
                        "data": None}, 409
            user.firebase_uid = uid
        else:
            display = (data.get("name") or claims.get("name") or "").strip()
            user = User(name=display[:120] or email.split("@")[0],
                        email=email, role=role or "user",
                        email_verified=True,
                        firebase_uid=uid)
            # Firebase users have no local password; store an unusable hash so
            # the NOT NULL column is satisfied and password login can't match.
            user.set_password(secrets.token_hex(32))
            db.session.add(user)

    display = (claims.get("name") or "").strip()
    if display and user.name == email.split("@")[0]:
        user.name = display[:120]
    user.email_verified = True
    db.session.commit()

    token = create_access_token(identity=str(user.id))
    refresh_token = create_refresh_token(identity=str(user.id))
    return {"status": "success", "message": "Logged in with Firebase.",
            "data": {"user": user.to_dict(), "token": token,
                     "refresh_token": refresh_token}}, 200


def refresh(user_id: str):
    return {"status": "success", "message": "Token refreshed.",
            "data": {"token": create_access_token(identity=str(user_id))}}, 200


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


def verify_email(data: dict):
    row = AuthToken.consume((data.get("token") or "").strip(), "verify")
    if not row:
        return {"status": "error",
                "message": "Invalid or expired verification link.",
                "data": None}, 400
    user = User.query.get(row.user_id)
    if not user:
        return {"status": "error", "message": "Account not found.",
                "data": None}, 400
    user.email_verified = True
    db.session.commit()
    return {"status": "success", "message": "Email verified.",
            "data": user.to_dict()}, 200


def resend_verification(data: dict):
    email = (data.get("email") or "").strip().lower()
    user = User.query.filter_by(email=email).first()
    payload = {}
    if user and not user.email_verified:
        token = AuthToken.issue(user.id, "verify")
        sent = mail_service.send_mail(
            user.email, "Verify your email",
            mail_service.verification_body(token))
        _token_if_local(payload, token, sent)
    return {"status": "success",
            "message": "If the account exists and is unverified, a new link was sent.",
            "data": payload}, 200


def forgot_password(data: dict):
    email = (data.get("email") or "").strip().lower()
    user = User.query.filter_by(email=email).first()
    payload = {}
    if user:
        token = AuthToken.issue(user.id, "reset", hours=1)
        sent = mail_service.send_mail(
            user.email, "Reset your password", mail_service.reset_body(token))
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
