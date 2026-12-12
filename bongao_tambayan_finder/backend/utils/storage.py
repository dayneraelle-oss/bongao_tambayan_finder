"""Disk locations; public upload URLs are independent of the disk layout."""
import os


def upload_root(base_dir):
    return os.path.abspath(os.environ.get('UPLOAD_DIR') or os.path.join(base_dir, 'uploads'))


def backup_root(base_dir):
    return os.path.abspath(os.environ.get('BACKUP_DIR') or os.path.join(base_dir, 'backups'))
