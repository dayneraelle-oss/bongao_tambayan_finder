"""Flask app factory for Bongao Tambayan Finder.

System Flow:
    Client (browser/mobile)
      -> routes/* (Blueprints, JWT, validation)
      -> controllers/* (use-cases, ownership checks)
      -> services/* (search, upload, recommendation, rating math)
      -> database/connection.db + models/* (SQLAlchemy + SQLite)
      -> JSON response via utils/helper
"""
import os
import secrets
from datetime import datetime, timedelta

from flask import Flask, jsonify, redirect, request, send_from_directory
from flask_cors import CORS
from flask_jwt_extended import JWTManager
from werkzeug.exceptions import HTTPException

from database.connection import init_db
from models.token_blocklist import TokenBlocklist
from utils.helper import ensure_upload_dirs
from utils.storage import upload_root

jwt = JWTManager()


def _load_env_file(path: str) -> None:
    """Minimal .env loader so local config works without extra packages."""
    if not os.path.isfile(path):
        return
    with open(path, encoding="utf-8") as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            value = value.strip().strip('"').strip("'")
            os.environ.setdefault(key.strip(), value)


def create_app(base_dir: str | None = None) -> Flask:
    # Backend root (this file lives in backend/app/). Tests pass a temp dir.
    backend_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    base_dir = os.path.abspath(base_dir or backend_dir)
    _load_env_file(os.path.join(base_dir, ".env"))
    app = Flask(__name__,
                template_folder=os.path.join(backend_dir, "templates"),
                static_folder=os.path.join(backend_dir, "static"))

    app.config["BASE_DIR"] = base_dir
    app.config["AUTO_APPROVE_BUSINESSES"] = (
        os.environ.get("AUTO_APPROVE_BUSINESSES", "0").strip().lower()
        in ("1", "true", "yes"))
    app.config["SQLALCHEMY_DATABASE_URI"] = os.environ.get(
        "DATABASE_URL",
        "sqlite:///" + os.path.join(base_dir, "tambayan.db"))
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    jwt_secret = os.environ.get("JWT_SECRET_KEY", "").strip()
    if not jwt_secret:
        # No hardcoded fallback: a publicly known default would let anyone
        # forge admin tokens. Generate an ephemeral secret instead (tokens
        # won't survive a restart / aren't shared across workers, which forces
        # operators to configure a real JWT_SECRET_KEY in production).
        jwt_secret = secrets.token_hex(32)
        app.logger.warning(
            "JWT_SECRET_KEY is not set; using an ephemeral random secret. "
            "Set JWT_SECRET_KEY in the environment for persistent sessions.")
    app.config["JWT_SECRET_KEY"] = jwt_secret
    app.config["ALLOW_DEV_TOKENS"] = (
        os.environ.get("ALLOW_DEV_TOKENS", "0").strip().lower()
        in ("1", "true", "yes"))
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)
    app.config["JWT_REFRESH_TOKEN_EXPIRES"] = timedelta(days=30)
    try:
        max_upload_mb = int(os.environ.get("MAX_UPLOAD_MB", "25"))
    except ValueError:
        max_upload_mb = 25
    app.config["MAX_CONTENT_LENGTH"] = max_upload_mb * 1024 * 1024
    app.config["SMTP_HOST"] = os.environ.get("SMTP_HOST", "")
    try:
        app.config["SMTP_PORT"] = int(os.environ.get("SMTP_PORT", "587"))
    except ValueError:
        app.config["SMTP_PORT"] = 587
    app.config["SMTP_USER"] = os.environ.get("SMTP_USER", "")
    app.config["SMTP_PASSWORD"] = os.environ.get("SMTP_PASSWORD", "")
    app.config["SMTP_FROM"] = os.environ.get("SMTP_FROM", "")
    app.config["SMTP_USE_TLS"] = os.environ.get("SMTP_USE_TLS", "1") != "0"
    _smtp_ssl = os.environ.get("SMTP_USE_SSL", "").strip().lower()
    app.config["SMTP_USE_SSL"] = (
        _smtp_ssl in ("1", "true", "yes") if _smtp_ssl
        else app.config["SMTP_PORT"] == 465)
    app.config["PUBLIC_BASE_URL"] = os.environ.get("PUBLIC_BASE_URL", "").strip()
    app.config["CORS_ALLOWED_ORIGINS"] = {
        origin.strip().rstrip("/")
        for origin in os.environ.get("CORS_ALLOWED_ORIGINS", "").split(",")
        if origin.strip()
    }

    ensure_upload_dirs(base_dir)
    init_db(app)
    jwt.init_app(app)
    cors_origins = [
        "https://bongao-tambayan-finder.vercel.app",
        "https://bongao-tambayan-finder-5fuibqkk4-dayne-raelle.vercel.app",
        "https://bongao-tambayan-finder-git-main-dayne-raelle.vercel.app",
    ]
    CORS(app, resources={r"/api/*": {"origins": cors_origins}})

    @jwt.token_in_blocklist_loader
    def check_revoked(jwt_header, jwt_payload):
        if TokenBlocklist.query.filter_by(
                jti=jwt_payload.get("jti")).first() is not None:
            return True
        # A password reset invalidates every session started before the cutoff.
        sub = jwt_payload.get("sub")
        session_started_at = jwt_payload.get("session_started_at", jwt_payload.get("iat"))
        if sub and session_started_at is not None:
            from models.user import User
            try:
                user = User.query.get(int(sub))
            except (TypeError, ValueError):
                user = None
            if user is None:
                return True
            if user.token_invalid_before is not None:
                if datetime.utcfromtimestamp(session_started_at) < user.token_invalid_before:
                    return True
        return False

    # Return JWT failures with the same `message` shape as the rest of the API
    # so the frontend shows a real reason instead of axios' generic 401 text.
    @jwt.unauthorized_loader
    def _missing_token(reason):
        return jsonify({"status": "error", "message": reason,
                        "data": None}), 401

    @jwt.invalid_token_loader
    def _invalid_token(reason):
        return jsonify({"status": "error", "message": reason,
                        "data": None}), 422

    @jwt.expired_token_loader
    def _expired_token(jwt_header, jwt_payload):
        return jsonify({"status": "error", "message": "Session expired. Please log in again.",
                        "data": None}), 401

    @jwt.revoked_token_loader
    def _revoked_token(jwt_header, jwt_payload):
        return jsonify({"status": "error", "message": "Session ended. Please log in again.",
                        "data": None}), 401

    from services.backup_service import start_auto_backup
    start_auto_backup(app)

    # ---- blueprints ----
    from routes.auth_routes import auth_bp
    from routes.business_routes import business_bp
    from routes.product_routes import product_bp
    from routes.review_routes import review_bp
    from routes.favorite_routes import favorite_bp
    from routes.post_routes import post_bp
    from routes.report_routes import report_bp
    from routes.admin_routes import admin_bp
    from routes.notification_routes import notification_bp
    from routes.frontend_routes import frontend_bp

    app.register_blueprint(auth_bp)
    app.register_blueprint(business_bp)
    app.register_blueprint(product_bp)
    app.register_blueprint(review_bp)
    app.register_blueprint(favorite_bp)
    app.register_blueprint(post_bp)
    app.register_blueprint(report_bp)
    app.register_blueprint(admin_bp)
    app.register_blueprint(notification_bp)
    app.register_blueprint(frontend_bp)

    @app.after_request
    def add_cors_headers(response):
        # Same-origin requests need no CORS headers. For a separately hosted
        # frontend, explicitly list its origin(s) in CORS_ALLOWED_ORIGINS.
        origin = request.headers.get("Origin", "").rstrip("/")
        if origin and origin in app.config["CORS_ALLOWED_ORIGINS"]:
            response.headers["Access-Control-Allow-Origin"] = origin
            response.headers["Access-Control-Allow-Methods"] = (
                "GET, POST, PUT, PATCH, DELETE, OPTIONS")
            response.headers["Access-Control-Allow-Headers"] = (
                "Authorization, Content-Type")
            response.headers["Vary"] = "Origin"
        return response

    @app.errorhandler(HTTPException)
    def handle_http_error(error):
        # Keep API errors JSON so the frontend can read `message` reliably.
        if request.path.startswith("/api"):
            return jsonify({"status": "error", "message": error.description,
                            "data": None}), error.code
        return error

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        # Never leak an HTML traceback to the SPA: log it and return JSON.
        app.logger.exception("Unhandled error on %s", request.path)
        if request.path.startswith("/api"):
            return jsonify({"status": "error",
                            "message": "An unexpected error occurred.",
                            "data": None}), 500
        return "Internal Server Error", 500

    dist_dir = os.path.join(backend_dir, "frontend", "dist")
    if not os.path.isdir(dist_dir):
        dist_dir = os.path.join(os.path.dirname(backend_dir), "frontend", "dist")
    spa_index = os.path.join(dist_dir, "index.html")

    @app.get("/")
    def index():
        # React SPA when built, otherwise the server-rendered legacy home page.
        return redirect("/app" if os.path.isfile(spa_index) else "/home")

    @app.get("/api")
    @app.get("/api/")
    def api_info():
        return jsonify({
            "status": "success",
            "message": "Bongao Tambayan Finder API",
            "endpoints": [
                "POST /api/auth/register",
                "POST /api/auth/login",
                "GET  /api/auth/me",
                "GET  /api/businesses",
                "GET  /api/businesses/search?q=&category=&barangay=&amenities=&min_rating=&price_range=&verified_only=&open_now=&has_location=&sort_by=&lat=&lng=&radius_km=",
                "GET  /api/businesses/categories",
                "GET  /api/businesses/amenities",
                "GET  /api/businesses/recommended?user_id=",
                "GET  /api/businesses/<id>",
                "POST /api/businesses (auth)",
                "GET  /api/businesses/<id>/products",
                "GET  /api/products/<id>",
                "GET  /api/businesses/<id>/reviews",
                "POST /api/businesses/<id>/reviews (auth)",
                "POST /api/businesses/<id>/favorite (auth)",
                "GET  /api/favorites (auth)",
                "GET  /api/businesses/mine (auth owner list)",
                "GET  /api/feed (seller posts)",
                "POST /api/businesses/<id>/posts (auth owner, photo)",
                "POST /api/posts/<id>/like (auth)",
                "GET/POST /api/posts/<id>/comments (POST needs auth)",
                "POST /api/reports (auth: report business/review/post/comment)",
                "GET  /api/admin/stats (admin)",
                "GET/PUT /api/admin/businesses (admin verify/approve)",
                "GET/DELETE /api/admin/reviews, /api/admin/posts, /api/admin/comments (admin)",
                "GET/PUT /api/admin/reports (admin resolve/dismiss)",
                "GET/PUT /api/admin/users (admin roles)",
                "GET  /api/admin/backup (admin DB backup)",
            ],
            "ui": "/app" if os.path.isfile(spa_index) else "/home",
            "pages": [
                "GET /app (React app, when built)",
                "GET /home (browse + search)",
                "GET /register (choose role user/owner)",
                "GET /login",
                "GET /dashboard (owner: create profile, photo, location, products)",
                "GET /business/<id> (detail + reviews)",
            ],
        }), 200

    @app.get("/app")
    @app.get("/app/")
    def app_index():
        if not os.path.isfile(spa_index):
            return redirect("/home")
        return send_from_directory(dist_dir, "index.html")

    @app.get("/app/<path:filename>")
    def app_asset(filename: str):
        if not os.path.isfile(spa_index):
            return redirect("/home")
        if os.path.isfile(os.path.join(dist_dir, filename)):
            return send_from_directory(dist_dir, filename)
        # Client-side route -> let React Router handle it.
        return send_from_directory(dist_dir, "index.html")

    @app.get("/assets/<path:filename>")
    def spa_assets(filename: str):
        # The Vite build references assets from the site root (/assets/...), so
        # serve them even when the SPA itself is mounted under /app. This also
        # keeps the same build working on root-hosted static hosts (e.g. Vercel).
        if not os.path.isfile(spa_index):
            return redirect("/home")
        return send_from_directory(os.path.join(dist_dir, "assets"), filename)

    @app.get("/uploads/<path:filename>")
    def uploads(filename: str):
        return send_from_directory(upload_root(base_dir), filename)

    @app.get("/health")
    def health():
        return jsonify({"status": "success", "message": "OK"}), 200

    return app

