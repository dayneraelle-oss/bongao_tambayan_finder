"""Notification use-cases."""
from models.notification import Notification


def list_notifications(user_id: int, unread_only: bool = False, limit: int = 50):
    query = Notification.query.filter_by(user_id=user_id)
    if unread_only:
        query = query.filter_by(is_read=False)
    rows = query.order_by(Notification.created_at.desc()).limit(min(limit, 100)).all()
    return {"status": "success", "message": "OK",
            "data": [n.to_dict() for n in rows]}, 200


def unread_count(user_id: int):
    count = Notification.query.filter_by(user_id=user_id, is_read=False).count()
    return {"status": "success", "message": "OK",
            "data": {"count": count}}, 200


def mark_read(notification_id: int, user_id: int):
    item = Notification.query.get(notification_id)
    if not item or item.user_id != user_id:
        return {"status": "error", "message": "Notification not found.",
                "data": None}, 404
    item.is_read = True
    from database.connection import db
    db.session.commit()
    return {"status": "success", "message": "Notification marked as read.",
            "data": item.to_dict()}, 200


def mark_all_read(user_id: int):
    from database.connection import db
    for item in Notification.query.filter_by(user_id=user_id, is_read=False).all():
        item.is_read = True
    db.session.commit()
    return {"status": "success", "message": "All notifications marked as read.",
            "data": None}, 200
