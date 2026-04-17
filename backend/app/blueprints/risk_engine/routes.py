from flask import Blueprint, jsonify, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...services.risk_service import compute_risk, fetch_recent_trend


risk_bp = Blueprint('risk_engine', __name__)


@risk_bp.get('/my-score')
@jwt_required()
def my_score():
    db = get_db()
    user = db.users.find_one({'_id': ObjectId(g.user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    risk = compute_risk(user, persist_snapshot=True)
    trend = fetch_recent_trend(user['_id'])
    return jsonify({'risk': risk, 'trend': trend})


@risk_bp.get('/score/<user_id>')
@jwt_required(admin_only=True)
def score_for_user(user_id):
    db = get_db()
    user = db.users.find_one({'_id': ObjectId(user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    risk = compute_risk(user, persist_snapshot=True)
    return jsonify({'risk': risk})
