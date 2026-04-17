from datetime import datetime, timezone

from ..utils.db import get_db


def push_notification(user_id, event_type: str, title: str, message: str, metadata=None):
    db = get_db()
    payload = {
        'user_id': user_id,
        'event_type': event_type,
        'title': title,
        'message': message,
        'metadata': metadata or {},
        'is_read': False,
        'created_at': datetime.now(timezone.utc),
    }
    db.notifications.insert_one(payload)



def notify_admins(event_type: str, title: str, message: str, metadata=None):
    db = get_db()
    admins = db.users.find({'role': 'admin'}, {'_id': 1})
    for admin in admins:
        push_notification(admin['_id'], event_type, title, message, metadata)
