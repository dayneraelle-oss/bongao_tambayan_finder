"""User report/flag endpoint.

POST /api/reports (auth)  {target_type, target_id, reason}
"""
from flask import Blueprint, jsonify, request
from flask_jwt_extended import get_jwt_identity, jwt_required

from controllers import report_controller
from utils.rate_limit import rate_limit

report_bp = Blueprint("report", __name__, url_prefix="/api/reports")


@report_bp.post("")
@rate_limit(30, 60, "report")
@jwt_required()
def create():
    body, code = report_controller.create_report(
        int(get_jwt_identity()), request.get_json(silent=True) or {})
    return jsonify(body), code
