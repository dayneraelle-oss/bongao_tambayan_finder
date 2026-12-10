"""Verify Firebase ID tokens without a service account.

Flow:
    Browser signs the user in with the Firebase client SDK, then sends the
    resulting ID token to POST /api/auth/firebase. We validate that token's
    signature against Google's public certificates (via google-auth), then
    the controller maps it to a local user and issues the app's own JWT.

No service-account JSON is required: google-auth fetches and caches the
public keys for the ``securetoken`` issuer automatically.
"""
import os

from google.auth.transport import requests as google_requests
from google.oauth2 import id_token


class FirebaseAuthError(Exception):
    """Raised when a Firebase ID token cannot be trusted."""


def project_id() -> str:
    return (os.environ.get("FIREBASE_PROJECT_ID") or "").strip()


def is_configured() -> bool:
    return bool(project_id())


def verify_id_token(token: str) -> dict:
    """Return the verified token claims, or raise FirebaseAuthError."""
    if not token:
        raise FirebaseAuthError("Missing Firebase ID token.")
    audience = project_id()
    if not audience:
        raise FirebaseAuthError(
            "Firebase auth is not configured (set FIREBASE_PROJECT_ID).")
    try:
        claims = id_token.verify_firebase_token(
            token, google_requests.Request(), audience=audience)
    except Exception as exc:  # bad signature, expired, wrong audience, etc.
        raise FirebaseAuthError("Invalid or expired Firebase token.") from exc
    if not (claims.get("user_id") or claims.get("sub")):
        raise FirebaseAuthError("Firebase token is missing a user id.")
    return claims
