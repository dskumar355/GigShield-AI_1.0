from flask import Blueprint, jsonify, request, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc
from ...services.plan_service import get_plan
from ...services.fraud_service import evaluate_claim


fraud_bp = Blueprint('fraud_detection', __name__)


@fraud_bp.post('/evaluate')
@jwt_required()
def evaluate_live_claim():
    payload = request.get_json(force=True)
    db = get_db()

    user = db.users.find_one({'_id': ObjectId(g.user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    plan = get_plan(user.get('active_plan', 'basic'))
    result = evaluate_claim(user, payload, plan)
    return jsonify({'fraud_result': result})


@fraud_bp.get('/alerts')
@jwt_required(admin_only=True)
def alerts():
    db = get_db()
    flagged = db.claims.find({'status': 'flagged'}).sort('created_at', -1)
    output = []
    for claim in flagged:
        user = db.users.find_one({'_id': claim['user_id']}, {'name': 1, 'email': 1})
        claim_data = serialize_doc(claim)
        claim_data['user'] = serialize_doc(user)
        output.append(claim_data)
    return jsonify({'alerts': output})
