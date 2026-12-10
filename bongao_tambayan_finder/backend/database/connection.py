"""Shared SQLAlchemy instance + init helper.

System Flow:
    routes -> controllers -> services -> database (db) -> SQLite
"""
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import inspect, text

db = SQLAlchemy()

# Lightweight forward-only migrations (SQLite and Postgres).
_TABLE_COLUMNS = {
    "businesses": {
        "amenities": "ALTER TABLE businesses ADD COLUMN amenities TEXT DEFAULT '[]'",
        "view_count": "ALTER TABLE businesses ADD COLUMN view_count INTEGER DEFAULT 0",
        "is_verified": "ALTER TABLE businesses ADD COLUMN is_verified BOOLEAN DEFAULT 0",
        "photos": "ALTER TABLE businesses ADD COLUMN photos TEXT DEFAULT '[]'",
        "hours": "ALTER TABLE businesses ADD COLUMN hours TEXT DEFAULT '[]'",
        "events": "ALTER TABLE businesses ADD COLUMN events TEXT DEFAULT '[]'",
        "promos": "ALTER TABLE businesses ADD COLUMN promos TEXT DEFAULT '[]'",
    },
    "reviews": {
        "owner_reply": "ALTER TABLE reviews ADD COLUMN owner_reply TEXT DEFAULT ''",
        "owner_replied_at": "ALTER TABLE reviews ADD COLUMN owner_replied_at TIMESTAMP",
    },
    "users": {
        "email_verified": "ALTER TABLE users ADD COLUMN email_verified BOOLEAN DEFAULT TRUE",
        "firebase_uid": "ALTER TABLE users ADD COLUMN firebase_uid VARCHAR(128)",
        "token_invalid_before": "ALTER TABLE users ADD COLUMN token_invalid_before TIMESTAMP",
    },
}


def _ensure_columns():
    inspector = inspect(db.engine)
    tables = set(inspector.get_table_names())
    with db.engine.begin() as conn:
        for table, columns in _TABLE_COLUMNS.items():
            if table not in tables:
                continue
            existing = {c["name"] for c in inspector.get_columns(table)}
            for name, statement in columns.items():
                if name not in existing:
                    conn.execute(text(statement))


def _ensure_sequences():
    """Postgres only: keep serial id sequences ahead of existing rows.

    Seed scripts that insert explicit ids leave the sequence behind, so the
    next auto-generated id collides with an existing row (UniqueViolation on
    *_pkey). Re-sync each sequence to MAX(id) at startup.
    """
    if db.engine.dialect.name != "postgresql":
        return
    with db.engine.begin() as conn:
        for table in db.metadata.tables:
            seq = conn.execute(
                text("SELECT pg_get_serial_sequence(:t, 'id')"),
                {"t": table},
            ).scalar()
            if not seq:
                continue
            conn.execute(text(
                f"SELECT setval('{seq}', "
                f"COALESCE((SELECT MAX(id) FROM {table}), 1), "
                f"(SELECT MAX(id) FROM {table}) IS NOT NULL)"
            ))


def init_db(app):
    """Bind db to app, create all tables, and apply small schema upgrades."""
    db.init_app(app)
    with app.app_context():
        # Import here so models are registered before create_all()
        from database import models  # noqa: F401
        db.create_all()
        _ensure_columns()
        _ensure_sequences()
