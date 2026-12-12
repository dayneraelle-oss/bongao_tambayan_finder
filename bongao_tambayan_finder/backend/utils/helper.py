"""Shared response + pagination helpers."""
import os
import re
from datetime import datetime

from flask_jwt_extended import get_jwt_identity, verify_jwt_in_request
from utils.storage import upload_root


def success(data=None, message="OK", code=200):
    return {"status": "success", "message": message, "data": data}, code


def error(message="Error", code=400):
    return {"status": "error", "message": message, "data": None}, code


def _paginate(source, page, per_page, count, slice_items):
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
    total = count(source)
    items = slice_items(source, (page - 1) * per_page, per_page)
    return {
        "items": items,
        "meta": {
            "page": page,
            "per_page": per_page,
            "total": total,
            "pages": (total + per_page - 1) // per_page,
        },
    }


def paginate_query(query, page=1, per_page=10):
    return _paginate(query, page, per_page, lambda q: q.count(),
                     lambda q, start, size: q.offset(start).limit(size).all())


def paginate_items(items, page=1, per_page=10):
    return _paginate(items, page, per_page, len,
                     lambda rows, start, size: rows[start:start + size])


def slugify(text: str) -> str:
    text = (text or "").lower().strip()
    text = re.sub(r"[^a-z0-9]+", "-", text).strip("-")
    return text or "img"


def timestamp_prefix() -> str:
    return datetime.utcnow().strftime("%Y%m%d%H%M%S")


def ensure_upload_dirs(base_dir: str) -> None:
    for sub in ("business_images", "business_photos", "product_images", "post_images"):
        os.makedirs(os.path.join(upload_root(base_dir), sub), exist_ok=True)


def optional_user_id():
    """User id for public pages; expired/invalid tokens are treated as anonymous."""
    try:
        verify_jwt_in_request(optional=True)
        identity = get_jwt_identity()
        return int(identity) if identity else None
    except Exception:
        return None
