"""Create a timestamped backup of the configured database and uploads.

Usage:
    python backup.py                   # writes backups/tambayan-YYYYmmdd-HHMMSS/
    python backup.py D:/path/dest      # custom destination directory
"""
import os
import shutil
import sys
from datetime import datetime, timezone

from sqlalchemy import MetaData, create_engine
from sqlalchemy.schema import CreateTable
from utils.storage import backup_root, upload_root

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def _load_env_file(path: str) -> None:
    if not os.path.isfile(path):
        return
    with open(path, encoding="utf-8") as handle:
        for raw in handle:
            line = raw.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, value = line.split("=", 1)
            os.environ.setdefault(key.strip(), value.strip().strip('"').strip("'"))


def database_url(base_dir: str = BASE_DIR) -> str:
    _load_env_file(os.path.join(base_dir, ".env"))
    return os.environ.get(
        "DATABASE_URL", "sqlite:///" + os.path.join(base_dir, "tambayan.db"))


def _literal(value, dialect: str) -> str:
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "TRUE" if value else "FALSE"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, (bytes, bytearray, memoryview)):
        raw = bytes(value).hex()
        return f"'\\x{raw}'" if dialect == "postgresql" else f"X'{raw}'"
    return "'" + str(value).replace("'", "''") + "'"


def build_dump(url: str) -> bytes:
    """Dump schema and rows as portable SQL for SQLite or Postgres."""
    engine = create_engine(url)
    metadata = MetaData()
    metadata.reflect(bind=engine)
    lines = ["-- Bongao Tambayan Finder database backup"]
    try:
        with engine.connect() as conn:
            for table in metadata.sorted_tables:
                lines.append(str(CreateTable(table).compile(engine)).strip() + ";")
            for table in metadata.sorted_tables:
                columns = ", ".join(c.name for c in table.columns)
                for row in conn.execute(table.select()):
                    values = ", ".join(_literal(v, engine.dialect.name) for v in row)
                    lines.append(
                        f"INSERT INTO {table.name} ({columns}) VALUES ({values});")
    finally:
        engine.dispose()
    return ("\n".join(lines) + "\n").encode("utf-8")


def create_backup(dest: str | None = None, base_dir: str = BASE_DIR,
                  url: str | None = None) -> str:
    data = build_dump(url or database_url(base_dir))
    stamp = datetime.now(timezone.utc).strftime("%Y%m%d-%H%M%S")
    if dest:
        root = os.path.abspath(dest)
    else:
        root = os.path.join(backup_root(base_dir), f"tambayan-{stamp}")
    os.makedirs(root, exist_ok=True)
    db_path = os.path.join(root, "database.sql")
    with open(db_path, "wb") as handle:
        handle.write(data)

    uploads_src = upload_root(base_dir)
    if os.path.isdir(uploads_src):
        uploads_dest = os.path.join(root, "uploads")
        if os.path.exists(uploads_dest):
            shutil.rmtree(uploads_dest)
        shutil.copytree(uploads_src, uploads_dest)
    return root


def prune_backups(base_dir: str = BASE_DIR, keep: int = 10) -> None:
    backup_dir = backup_root(base_dir)
    if not os.path.isdir(backup_dir):
        return
    entries = []
    for name in os.listdir(backup_dir):
        full = os.path.join(backup_dir, name)
        if os.path.isdir(full) and name.startswith("tambayan-"):
            entries.append(full)
    entries.sort(reverse=True)
    for old in entries[max(keep, 1):]:
        shutil.rmtree(old, ignore_errors=True)


def main() -> int:
    try:
        dest = create_backup(
            os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else None)
    except Exception as exc:
        print(f"Backup failed: {exc}")
        return 1
    print(f"Backup written to {dest}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
