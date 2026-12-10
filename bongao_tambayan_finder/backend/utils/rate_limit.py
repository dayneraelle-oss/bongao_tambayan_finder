"""Simple in-memory per-IP rate limiting for sensitive endpoints."""
from collections import defaultdict, deque
from functools import wraps
from time import monotonic

from flask import jsonify, request

_HITS = defaultdict(deque)


def rate_limit(max_requests: int = 60, window_seconds: int = 60,
               key_prefix: str = "generic"):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            key = (key_prefix, request.remote_addr or "unknown")
            now = monotonic()
            hits = _HITS[key]
            while hits and hits[0] <= now - window_seconds:
                hits.popleft()
            if len(hits) >= max_requests:
                return jsonify({"status": "error",
                                "message": "Too many requests. Try again shortly.",
                                "data": None}), 429
            hits.append(now)
            return fn(*args, **kwargs)
        return wrapper
    return decorator
