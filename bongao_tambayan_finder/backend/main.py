"""Entry point: python main.py  ->  http://127.0.0.1:5000"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app import create_app

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
app = create_app(BASE_DIR)

if __name__ == "__main__":
    debug = os.environ.get("FLASK_DEBUG", "0").strip().lower() in ("1", "true", "yes")
    app.run(host=os.environ.get("HOST", "127.0.0.1"),
            port=int(os.environ.get("PORT", "5000")), debug=debug)
