"""Background scheduler for automatic DB+uploads backups."""
import atexit
import logging
import os
import shutil
import threading

from backup import create_backup, prune_backups

_started = False
_lock = threading.Lock()
_logger = logging.getLogger(__name__)


def _enabled() -> bool:
    return os.environ.get("AUTO_BACKUP", "1").strip().lower() not in {"0", "false", "no", "off"}


def _interval_seconds() -> int:
    try:
        hours = float(os.environ.get("BACKUP_INTERVAL_HOURS", "24"))
    except ValueError:
        hours = 24.0
    return max(int(hours * 3600), 300)


def _keep_count() -> int:
    try:
        return max(int(os.environ.get("BACKUP_KEEP", "10")), 1)
    except ValueError:
        return 10


def run_backup_once(base_dir: str) -> str:
    path = create_backup(base_dir=base_dir)
    prune_backups(base_dir=base_dir, keep=_keep_count())
    _logger.info("Automatic backup created: %s", path)
    return path


def start_auto_backup(app) -> None:
    global _started
    if not _enabled():
        app.logger.info("Automatic backups disabled (AUTO_BACKUP=0).")
        return
    # Avoid double-start under Flask reloader.
    if app.debug and os.environ.get("WERKZEUG_RUN_MAIN") != "true":
        return
    with _lock:
        if _started:
            return
        _started = True

    base_dir = app.config["BASE_DIR"]
    interval = _interval_seconds()

    def loop():
        # Run one backup on startup, then on interval.
        while True:
            try:
                run_backup_once(base_dir)
            except Exception:
                _logger.exception("Automatic backup failed")
            stop.wait(interval)

    stop = threading.Event()
    thread = threading.Thread(target=loop, name="auto-backup", daemon=True)
    thread.start()
    atexit.register(stop.set)
    app.logger.info("Automatic backups enabled (every %s hours, keep %s).",
                    round(interval / 3600, 2), _keep_count())
