"""Audit trail for moderation decisions on reports."""
from datetime import datetime

from database.connection import db


class ReportAudit(db.Model):
    __tablename__ = "report_audits"

    id = db.Column(db.Integer, primary_key=True)
    report_id = db.Column(db.Integer, db.ForeignKey("reports.id", ondelete="CASCADE"),
                          nullable=False, index=True)
    actor_id = db.Column(db.Integer, db.ForeignKey("users.id"), nullable=True)
    action = db.Column(db.String(40), nullable=False)
    from_status = db.Column(db.String(20), default="")
    to_status = db.Column(db.String(20), default="")
    note = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    report = db.relationship("Report", backref=db.backref(
        "audits", lazy=True, cascade="all, delete-orphan",
        order_by="ReportAudit.created_at.desc()"))
    actor = db.relationship("User", backref=db.backref("report_audits", lazy=True))

    def to_dict(self) -> dict:
        return {
            "id": self.id,
            "report_id": self.report_id,
            "actor_id": self.actor_id,
            "actor_name": self.actor.name if getattr(self, "actor", None) else None,
            "action": self.action,
            "from_status": self.from_status,
            "to_status": self.to_status,
            "note": self.note,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }

    @classmethod
    def record(cls, report_id: int, actor_id: int | None, action: str,
               from_status: str = "", to_status: str = "", note: str = ""):
        row = cls(report_id=report_id, actor_id=actor_id, action=action,
                  from_status=from_status, to_status=to_status, note=note[:500])
        db.session.add(row)
        return row
