"""Shared response + pagination helpers."""
import os
import re
from datetime import datetime

from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request


def success(data=None, message="OK", code=200):
    return {"status": "success", "message": message, "data": data}, code


def error(message="Error", code=400):
    return {"status": "error", "message": message, "data": None}, code


def paginate_query(query, page: int = 1, per_page: int = 10):
    try:
        page = int(page or 1)
    except (TypeError, ValueError):
        page = 1
    try:
        per_page = int(per_page or 10)
    except (TypeError, ValueError):
        per_page = 10
    page = max(page, 1)
    per_page = min(max(per_page, 1), 50)
    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()
    return {
        "items": items,
        "meta": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }


def slugify(text: str) -> str:
    text = (text or "").lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "img"


def timestamp_prefix() -> str:
    return datetime.utcnow().strftime("%Y%m%d%H%M%S")


def ensure_upload_dirs(base_dir: str) -> None:
    for sub in ("business_images", "business_photos", "product_images", "post_images"):
        os.makedirs(os.path.join(base_dir, "uploads", sub), exist_ok=True)


def optional_user_id():
    """User id for public pages; expired/invalid tokens are treated as anonymous."""
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        return int(identity) if identity else None
    except Exception:
        return None
