"""Import all models so SQLAlchemy registers them before create_all().

System Flow: database/models.py is imported once by database/connection.init_db().
"""
from models.user import User  # noqa: F401
from models.auth_token import AuthToken  # noqa: F401
from models.notification import Notification  # noqa: F401
from models.report_audit import ReportAudit  # noqa: F401
from models.token_blocklist import TokenBlocklist  # noqa: F401
from models.business import Business  # noqa: F401
from models.product import Product  # noqa: F401
from models.review import Review  # noqa: F401
from models.favorite import Favorite  # noqa: F401
from models.post import Post, PostLike, PostComment  # noqa: F401
from models.report import Report  # noqa: F401
