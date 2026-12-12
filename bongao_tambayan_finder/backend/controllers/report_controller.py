"""Report / flag use-cases."""
from datetime import datetime

from database.connection import db
from models.business import Business
from models.notification import Notification
from models.post import Post, PostComment
from models.report import REPORT_STATUSES, TARGET_TYPES, Report
from models.report_audit import ReportAudit
from models.review import Review

MAX_REASON = 500


def _target_exists(target_type: str, target_id: int) -> bool:
    model = {
        "business": Business,
        "review": Review,
        "post": Post,
        "comment": PostComment,
    }.get(target_type)
    return bool(model and model.query.get(target_id))


def _target_preview(target_type: str, target_id: int) -> str:
    if target_type == "business":
        b = Business.query.get(target_id)
        return b.name if b else "(deleted business)"
    if target_type == "review":
        r = Review.query.get(target_id)
        return (r.comment or f"{r.rating}-star review")[:140] if r else "(deleted review)"
    if target_type == "post":
        p = Post.query.get(target_id)
        return (p.caption or "(photo post)")[:140] if p else "(deleted post)"
    if target_type == "comment":
        c = PostComment.query.get(target_id)
        return c.text[:140] if c else "(deleted comment)"
    return ""


def create_report(user_id: int, data: dict):
    target_type = str(data.get("target_type", "")).strip().lower()
    try:
        target_id = int(data.get("target_id"))
    except (TypeError, ValueError):
        return {"status": "error", "message": "Invalid target id.",
                "data": None}, 400
    reason = (data.get("reason") or "").strip()
    if target_type not in TARGET_TYPES:
        return {"status": "error",
                "message": f"target_type must be one of: {', '.join(sorted(TARGET_TYPES))}.",
                "data": None}, 400
    if len(reason) < 3:
        return {"status": "error", "message": "Please describe the problem.",
                "data": None}, 400
    if len(reason) > MAX_REASON:
        return {"status": "error", "message": "Report reason is too long.",
                "data": None}, 400
    if not _target_exists(target_type, target_id):
        return {"status": "error", "message": "Reported content not found.",
                "data": None}, 404
    existing = Report.query.filter_by(
        reporter_id=user_id, target_type=target_type, target_id=target_id,
        status="open").first()
    if existing:
        return {"status": "success",
                "message": "You already reported this. Our moderators will review it.",
                "data": existing.to_dict()}, 200
    report = Report(reporter_id=user_id, target_type=target_type,
                    target_id=target_id, reason=reason)
    db.session.add(report)
    db.session.commit()
    ReportAudit.record(report.id, user_id, "created", "", "open", reason[:200])
    db.session.commit()
    Notification.notify_admins(
        "report", "New report", f"{report.target_type} #{report.target_id}: {reason[:120]}",
        "/admin/moderation")
    return {"status": "success",
            "message": "Report submitted. Thank you for keeping the community safe.",
            "data": report.to_dict()}, 201


def list_reports(status: str = "open"):
    query = Report.query
    if status in REPORT_STATUSES:
        query = query.filter_by(status=status)
    rows = query.order_by(Report.created_at.desc()).all()
    result = []
    for r in rows:
        item = r.to_dict()
        item["target_preview"] = _target_preview(r.target_type, r.target_id)
        result.append(item)
    return result


def resolve_report(report_id: int, status: str, actor_id: int | None = None,
                   note: str = ""):
    if not isinstance(note, str):
        return {"status": "error", "message": "Note must be text.", "data": None}, 400
    if status not in ("resolved", "dismissed"):
        return {"status": "error", "message": "Invalid report status.",
                "data": None}, 400
    report = Report.query.get(report_id)
    if not report:
        return {"status": "error", "message": "Report not found.",
                "data": None}, 404
    if report.status != 'open':
        return {"status": "error", "message": "This report was already handled.", "data": None}, 409
    previous = report.status
    report.status = status
    report.reviewed_at = datetime.utcnow()
    ReportAudit.record(report.id, actor_id, status, previous, status, note)
    db.session.commit()
    if report.reporter_id != actor_id:
        Notification.create(
            report.reporter_id, "report", f"Report {status}",
            f"Your report #{report.id} was {status}.", "/favorites")
    return {"status": "success", "message": "Report updated.",
            "data": report.to_dict()}, 200


def report_history(report_id: int):
    if not Report.query.get(report_id):
        return {"status": "error", "message": "Report not found.",
                "data": None}, 404
    rows = (ReportAudit.query.filter_by(report_id=report_id)
            .order_by(ReportAudit.created_at.desc()).all())
    return {"status": "success", "message": "OK",
            "data": [r.to_dict() for r in rows]}, 200


def bulk_resolve(ids: list, status: str, actor_id: int, note: str = ""):
    if (not isinstance(ids, list) or not 1 <= len(ids) <= 100
            or any(type(report_id) is not int or report_id <= 0 for report_id in ids)):
        return {"status": "error", "message": "Select 1–100 valid reports.", "data": None}, 400
    if not isinstance(note, str):
        return {"status": "error", "message": "Note must be text.", "data": None}, 400
    if status not in ("resolved", "dismissed"):
        return {"status": "error", "message": "Invalid report status.",
                "data": None}, 400
    updated = 0
    for report_id in dict.fromkeys(ids):
        report = Report.query.get(report_id)
        if not report or report.status != 'open':
            continue
        previous = report.status
        report.status = status
        report.reviewed_at = datetime.utcnow()
        ReportAudit.record(report.id, actor_id, f"bulk_{status}",
                           previous, status, note)
        if report.reporter_id != actor_id:
            Notification.create(
                report.reporter_id, "report", f"Report {status}",
                f"Your report #{report.id} was {status}.", "/favorites")
        updated += 1
    if updated:
        db.session.commit()
    return {"status": "success",
            "message": f"{updated} report(s) marked {status}.",
            "data": {"updated": updated}}, 200
