from flask import Blueprint, jsonify, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc


notifications_bp = Blueprint('notifications', __name__)


@notifications_bp.get('/')
@jwt_required()
def list_notifications():
    db = get_db()
    rows = db.notifications.find({'user_id': ObjectId(g.user_id)}).sort('created_at', -1).limit(50)
    notifications = [serialize_doc(row) for row in rows]
    unread = sum(1 for row in notifications if not row.get('is_read'))
    return jsonify({'notifications': notifications, 'unread_count': unread})


@notifications_bp.put('/<notification_id>/read')
@jwt_required()
def mark_read(notification_id):
    db = get_db()
    db.notifications.update_one(
        {'_id': ObjectId(notification_id), 'user_id': ObjectId(g.user_id)},
        {'$set': {'is_read': True}}
    )
    return jsonify({'message': 'Notification marked as read'})
