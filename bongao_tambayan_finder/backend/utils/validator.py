"""Input validation helpers.

Flow: routes -> validator -> controller (reject early on bad input).
"""
import json
import re

from utils.constants import AMENITY_KEYS, CATEGORY_KEYS, VALID_PRICE

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
VALID_CATEGORIES = CATEGORY_KEYS


def is_valid_email(email) -> bool:
    if not isinstance(email, str):
        return False
    email = email.strip()
    return bool(email and len(email) <= 120 and EMAIL_RE.match(email))


def validate_register(data: dict) -> str | None:
    name = data.get("name")
    if not isinstance(name, str) or len(name.strip()) < 2:
        return "Name must be at least 2 characters."
    if len(name.strip()) > 120:
        return "Name must be 120 characters or fewer."
    if not is_valid_email(data.get("email")):
        return "Invalid email address."
    password = data.get("password")
    if not isinstance(password, str) or len(password) < 6:
        return "Password must be at least 6 characters."
    if len(password) > 128:
        return "Password must be 128 characters or fewer."
    role = data.get("role")
    if role not in (None, "") and role not in ("user", "owner"):
        return "Invalid role."
    return None


def validate_login(data: dict) -> str | None:
    if not is_valid_email(data.get("email")):
        return "Invalid email address."
    if not isinstance(data.get("password"), str) or not data["password"]:
        return "Password is required."
    return None


def parse_amenities(value) -> list[str]:
    """Normalize amenities from JSON, a comma string, or a form list."""
    if value in (None, ""):
        return []
    if isinstance(value, (list, tuple, set)):
        raw = list(value)
    else:
        text = str(value).strip()
        if not text:
            return []
        if text.startswith("["):
            try:
                raw = json.loads(text)
            except (TypeError, ValueError):
                raw = text.split(",")
        else:
            raw = text.split(",")
    result = []
    for item in raw:
        key = str(item).strip().lower()
        if key in AMENITY_KEYS and key not in result:
            result.append(key)
    return result


def validate_amenities(value) -> str | None:
    if value in (None, ""):
        return None
    parsed = parse_amenities(value)
    if not parsed and str(value).strip() not in ("", "[]"):
        return f"Amenities must be chosen from: {', '.join(sorted(AMENITY_KEYS))}."
    return None


_BUSINESS_TEXT_LIMITS = {
    "name": 150,
    "address": 255,
    "contact": 50,
    "opening_hours": 120,
    "barangay": 100,
    "municipality": 100,
    "price_range": 20,
}


def validate_coordinates(latitude, longitude) -> str | None:
    if latitude in (None, "") and longitude in (None, ""):
        return None
    if latitude in (None, "") or longitude in (None, ""):
        return "Latitude and longitude must be provided together."
    for label, value, limit in (("Latitude", latitude, 90), ("Longitude", longitude, 180)):
        try:
            valid = not isinstance(value, bool) and -limit <= float(value) <= limit
        except (TypeError, ValueError, OverflowError):
            valid = False
        if not valid:
            return f"{label} must be a number between {-limit} and {limit}."
    return None


def validate_business(data: dict) -> str | None:
    name = data.get("name")
    if not isinstance(name, str) or len(name.strip()) < 2:
        return "Business name is required."
    if len(name.strip()) > _BUSINESS_TEXT_LIMITS["name"]:
        return "Business name must be 150 characters or fewer."
    category = data.get("category")
    if not category:
        return "Category is required."
    if not isinstance(category, str) or category not in VALID_CATEGORIES:
        return f"Category must be one of: {', '.join(sorted(VALID_CATEGORIES))}."
    price_range = data.get("price_range")
    if price_range:
        if not isinstance(price_range, str) or price_range not in VALID_PRICE:
            return "price_range must be ₱, ₱₱ or ₱₱₱."
    for field, limit in _BUSINESS_TEXT_LIMITS.items():
        if field in ("name", "price_range"):
            continue
        value = data.get(field)
        if value in (None, ""):
            continue
        if not isinstance(value, str):
            return f"{field.replace('_', ' ').capitalize()} must be text."
        if len(value) > limit:
            return (f"{field.replace('_', ' ').capitalize()} must be "
                    f"{limit} characters or fewer.")
    err = validate_amenities(data.get("amenities"))
    if err:
        return err
    return None


def validate_product(data: dict) -> str | None:
    name = data.get("name")
    if not isinstance(name, str) or not name.strip():
        return "Product name is required."
    if len(name.strip()) > 150:
        return "Product name must be 150 characters or fewer."
    try:
        price = float(data.get("price", 0))
    except (TypeError, ValueError):
        return "Price must be a number."
    if price < 0:
        return "Price cannot be negative."
    return None


def validate_review(data: dict) -> str | None:
    try:
        rating = int(data.get("rating", 0))
    except (TypeError, ValueError):
        return "Rating must be an integer 1-5."
    if rating < 1 or rating > 5:
        return "Rating must be between 1 and 5."
    return None
