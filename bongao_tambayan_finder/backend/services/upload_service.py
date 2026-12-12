"""Local image upload handling with lightweight resizing."""
import io
import os
import uuid

from PIL import Image, ImageOps
from werkzeug.utils import secure_filename
from werkzeug.security import safe_join

from utils.helper import slugify, timestamp_prefix
from utils.storage import upload_root

ALLOWED_EXT = {"png", "jpg", "jpeg", "webp", "gif"}
MAX_BYTES = 10 * 1024 * 1024  # 10 MB per image
MAX_DIM = 1600


def is_allowed(filename: str) -> bool:
    return "." in filename and \
        filename.rsplit(".", 1)[1].lower() in ALLOWED_EXT


def save_image(file_storage, base_dir: str, subfolder: str) -> str:
    """Validate, resize and save an image; return its relative path."""
    if file_storage is None or not getattr(file_storage, "filename", ""):
        raise ValueError("No file selected.")
    filename = secure_filename(file_storage.filename)
    if not is_allowed(filename):
        raise ValueError(f"Allowed types: {', '.join(sorted(ALLOWED_EXT))}.")

    raw = file_storage.read()
    if len(raw) > MAX_BYTES:
        raise ValueError("File too large (max 10 MB).")
    try:
        image = Image.open(io.BytesIO(raw))
        image = ImageOps.exif_transpose(image)
        image.thumbnail((MAX_DIM, MAX_DIM))
    except Exception:
        raise ValueError("Invalid image file.")

    ext = filename.rsplit(".", 1)[1].lower()
    if ext in ("jpg", "jpeg") and image.mode not in ("RGB", "L"):
        image = image.convert("RGB")
    new_name = (f"{timestamp_prefix()}_"
                f"{slugify(filename.rsplit('.', 1)[0])}_"
                f"{uuid.uuid4().hex[:6]}.{ext}")
    folder = os.path.join(upload_root(base_dir), subfolder)
    os.makedirs(folder, exist_ok=True)
    dest = os.path.join(folder, new_name)
    if ext in ("jpg", "jpeg"):
        image.save(dest, quality=85, optimize=True)
    elif ext == "webp":
        image.save(dest, quality=85, method=6)
    else:
        image.save(dest, optimize=True)
    return f"uploads/{subfolder}/{new_name}".replace("\\", "/")


def delete_image(base_dir: str, rel_path: str | None) -> None:
    if not rel_path or not rel_path.startswith('uploads/'):
        return
    abs_path = safe_join(upload_root(base_dir), rel_path.removeprefix('uploads/'))
    if abs_path:
        try:
            os.remove(abs_path)
        except (FileNotFoundError, IsADirectoryError):
            pass
