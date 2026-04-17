from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify, request, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc
from ...services.plan_service import get_plan, list_plans
from ...services.affordability_service import evaluate_affordability
from ...services.risk_service import compute_risk, fetch_recent_trend


users_bp = Blueprint('users', __name__)


@users_bp.get('/dashboard')
@jwt_required()
def worker_dashboard():
    db = get_db()
    user = db.users.find_one({'_id': ObjectId(g.user_id)}, {'password_hash': 0})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    plan = get_plan(user.get('active_plan', 'basic'))
    affordability = evaluate_affordability(float(user.get('monthly_income', 0)), float(plan['premium']))
    risk = compute_risk(user, persist_snapshot=True)

    claims_cursor = db.claims.find({'user_id': user['_id']}).sort('created_at', -1).limit(10)
    claims = [serialize_doc(doc) for doc in claims_cursor]

    claims_count = db.claims.count_documents({'user_id': user['_id']})
    approved_count = db.claims.count_documents({'user_id': user['_id'], 'status': 'approved'})

    income = float(user.get('monthly_income', 0))
    payout_total = db.claims.aggregate([
        {'$match': {'user_id': user['_id'], 'status': 'approved'}},
        {'$group': {'_id': None, 'total': {'$sum': '$payout_amount'}}}
    ])
    payout_total = list(payout_total)
    payout_value = round(payout_total[0]['total'], 2) if payout_total else 0

    return jsonify({
        'user': serialize_doc(user),
        'risk': risk,
        'active_plan': {
            'slug': user.get('active_plan', 'basic'),
            **plan,
        },
        'claims': claims,
        'summary': {
            'claims_count': claims_count,
            'approved_count': approved_count,
            'total_payout': payout_value,
            'income_vs_premium': {
                'monthly_income': income,
                'premium': plan['premium'],
                'status': affordability['status'],
                'ratio': affordability['ratio'],
            },
        },
        'affordability': affordability,
        'risk_trend': fetch_recent_trend(user['_id']),
    })


@users_bp.get('/claims')
@jwt_required()
def worker_claims():
    db = get_db()
    claims = db.claims.find({'user_id': ObjectId(g.user_id)}).sort('created_at', -1)
    return jsonify({'claims': [serialize_doc(claim) for claim in claims]})


@users_bp.get('/plans')
@jwt_required()
def plans():
    return jsonify({'plans': list_plans()})


@users_bp.put('/plan')
@jwt_required()
def update_plan():
    payload = request.get_json(force=True)
    plan_slug = payload.get('plan_slug')
    plan = get_plan(plan_slug, fallback=None)
    if not plan:
        return jsonify({'error': 'Invalid plan'}), 400

    db = get_db()
    db.users.update_one(
        {'_id': ObjectId(g.user_id)},
        {'$set': {'active_plan': plan_slug, 'updated_at': datetime.now(timezone.utc)}}
    )

    return jsonify({'message': 'Plan updated', 'active_plan': {'slug': plan_slug, **plan}})


@users_bp.get('/weather-aqi')
@jwt_required()
def weather_aqi():
    db = get_db()
    user = db.users.find_one({'_id': ObjectId(g.user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    risk = compute_risk(user, persist_snapshot=False)
    return jsonify({'weather_signal': risk['weather_signal'], 'current_risk': risk['score']})
