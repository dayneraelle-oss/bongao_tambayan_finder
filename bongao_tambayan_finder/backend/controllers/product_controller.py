"""Product / menu CRUD scoped under a business."""
from database.connection import db
from models.business import Business
from models.product import Product
from services.upload_service import save_image, delete_image
from utils.validator import validate_product


def _available(value) -> bool:
    if isinstance(value, bool):
        return value
    return str(value).strip().lower() in ("1", "true", "yes", "on")


def create_product(business_id: int, data: dict, user_id: int,
                   is_admin: bool = False, image_file=None, base_dir: str = "."):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not is_admin and b.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.", "data": None}, 403
    err = validate_product(data)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    p = Product(business_id=business_id, name=data["name"].strip()[:150],
                description=str(data.get("description") or ""),
                price=float(data.get("price", 0)),
                is_available=_available(data.get("is_available", True)))
    if image_file and getattr(image_file, "filename", ""):
        try:
            p.image = save_image(image_file, base_dir, "product_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
    db.session.add(p)
    db.session.commit()
    return {"status": "success", "message": "Product created.",
            "data": p.to_dict()}, 201


def list_products(business_id: int, user_id: int | None = None):
    b = Business.query.get(business_id)
    if not b:
        return {"status": "error", "message": "Business not found.",
                "data": None}, 404
    if not b.is_approved:
        from models.user import User
        u = User.query.get(user_id) if user_id else None
        is_admin = bool(u and u.role == "admin")
        if not is_admin and user_id != b.owner_id:
            return {"status": "error", "message": "Business not found.",
                    "data": None}, 404
    items = (Product.query.filter_by(business_id=business_id)
             .order_by(Product.created_at.desc()).all())
    return {"status": "success", "message": "OK",
            "data": [p.to_dict() for p in items]}, 200


def get_product(product_id: int, user_id: int | None = None):
    p = Product.query.get(product_id)
    if not p or not p.business:
        return {"status": "error", "message": "Product not found.",
                "data": None}, 404
    if not p.business.is_approved:
        from models.user import User
        u = User.query.get(user_id) if user_id else None
        is_admin = bool(u and u.role == "admin")
        if not is_admin and user_id != p.business.owner_id:
            return {"status": "error", "message": "Product not found.",
                    "data": None}, 404
    return {"status": "success", "message": "OK",
            "data": p.to_dict()}, 200


def update_product(product_id: int, data: dict, user_id: int,
                   is_admin: bool = False, image_file=None, base_dir: str = "."):
    p = Product.query.get(product_id)
    if not p:
        return {"status": "error", "message": "Product not found.",
                "data": None}, 404
    if not is_admin and p.business.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.", "data": None}, 403
    merged = {**p.to_dict(), **data}
    err = validate_product(merged)
    if err:
        return {"status": "error", "message": err, "data": None}, 400
    if "name" in data:
        p.name = str(data["name"]).strip()[:150]
    if "description" in data:
        p.description = str(data["description"] or "")
    if "price" in data:
        p.price = float(data["price"])
    if "is_available" in data:
        p.is_available = _available(data["is_available"])
    if image_file and getattr(image_file, "filename", ""):
        try:
            new_path = save_image(image_file, base_dir, "product_images")
        except ValueError as e:
            return {"status": "error", "message": str(e), "data": None}, 400
        delete_image(base_dir, p.image)
        p.image = new_path
    db.session.commit()
    return {"status": "success", "message": "Product updated.",
            "data": p.to_dict()}, 200


def delete_product(product_id: int, user_id: int, is_admin: bool = False,
                   base_dir: str = "."):
    p = Product.query.get(product_id)
    if not p:
        return {"status": "error", "message": "Product not found.",
                "data": None}, 404
    if not is_admin and p.business.owner_id != user_id:
        return {"status": "error", "message": "Forbidden.", "data": None}, 403
    delete_image(base_dir, p.image)
    db.session.delete(p)
    db.session.commit()
    return {"status": "success", "message": "Product deleted.",
            "data": None}, 200
