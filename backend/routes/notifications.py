from flask import Blueprint, g, jsonify, request
from sqlalchemy import func, update

from backend.extensions import db
from backend.models import Notification
from backend.permissions import error, login_required

notifications_bp = Blueprint("notifications", __name__, url_prefix="/api/notifications")

DEFAULT_LIMIT = 50
MAX_LIMIT = 100


def _unread_count(user_id):
    return db.session.scalar(
        db.select(func.count(Notification.id)).where(
            Notification.user_id == user_id,
            Notification.is_read.is_(False),
        )
    )


@notifications_bp.route("", methods=["GET"])
@login_required
def list_notifications():
    try:
        limit = int(request.args.get("limit", DEFAULT_LIMIT))
    except ValueError:
        return error("limit must be an integer", 400)
    limit = max(1, min(limit, MAX_LIMIT))

    query = db.select(Notification).where(Notification.user_id == g.user.id)
    if request.args.get("unread", "").lower() in ("1", "true", "yes"):
        query = query.where(Notification.is_read.is_(False))

    notifications = db.session.scalars(
        query.order_by(Notification.created_at.desc(), Notification.id.desc()).limit(limit)
    ).all()
    return jsonify({
        "notifications": [n.to_dict() for n in notifications],
        "count": len(notifications),
        "unread_count": _unread_count(g.user.id),
    }), 200


@notifications_bp.route("/unread-count", methods=["GET"])
@login_required
def unread_count():
    return jsonify({"unread_count": _unread_count(g.user.id)}), 200


@notifications_bp.route("/<int:notification_id>/read", methods=["PATCH", "POST"])
@login_required
def mark_notification_read(notification_id):
    notification = db.session.get(Notification, notification_id)
    if notification is None or notification.user_id != g.user.id:
        return error("Notification not found", 404)
    if not notification.is_read:
        notification.is_read = True
        db.session.commit()
    return jsonify({
        "notification": notification.to_dict(),
        "unread_count": _unread_count(g.user.id),
    }), 200


@notifications_bp.route("/read-all", methods=["POST"])
@login_required
def mark_all_notifications_read():
    result = db.session.execute(
        update(Notification)
        .where(Notification.user_id == g.user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    db.session.commit()
    return jsonify({
        "message": "All notifications marked as read",
        "updated": result.rowcount,
        "unread_count": 0,
    }), 200
