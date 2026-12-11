"""
Helpers for creating in-app notifications.

Route handlers call these inside the same transaction as the change that
triggered the notification, so a notification is only ever stored when the
underlying change commits.
"""

from backend.extensions import db
from backend.models import Notification


def notify_users(user_ids, actor, notification_type, message, case=None):
    """Queue a notification for each recipient except the actor.

    ``case`` may be None for events where the case no longer exists (or the
    recipient no longer has access to it); the message should then name the
    case itself. Returns the created notifications (not yet committed).
    """
    actor_id = actor.id if actor is not None else None
    created = []
    for user_id in dict.fromkeys(user_ids):
        if user_id is None or user_id == actor_id:
            continue
        notification = Notification(
            user_id=user_id,
            actor_id=actor_id,
            case_id=case.id if case is not None else None,
            type=notification_type,
            message=message,
        )
        db.session.add(notification)
        created.append(notification)
    return created


def notify_case_members(case, actor, notification_type, message):
    """Notify every member of ``case`` except the actor."""
    return notify_users(
        [member.user_id for member in case.members],
        actor,
        notification_type,
        message,
        case=case,
    )
