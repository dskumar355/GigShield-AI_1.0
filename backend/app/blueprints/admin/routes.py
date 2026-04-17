from datetime import datetime, timedelta, timezone

from flask import Blueprint, jsonify
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc
from ...services.risk_service import compute_risk


admin_bp = Blueprint('admin', __name__)


@admin_bp.get('/users')
@jwt_required(admin_only=True)
def users():
    db = get_db()
    users_cursor = db.users.find({'role': 'worker'}, {'password_hash': 0}).sort('created_at', -1)
    output = []
    for user in users_cursor:
        claims_count = db.claims.count_documents({'user_id': user['_id']})
        flagged_count = db.claims.count_documents({'user_id': user['_id'], 'status': 'flagged'})
        output.append({
            **serialize_doc(user),
            'claims_count': claims_count,
            'flagged_count': flagged_count,
        })
    return jsonify({'users': output})


@admin_bp.get('/claims')
@jwt_required(admin_only=True)
def claims():
    db = get_db()
    claims_cursor = db.claims.find().sort('created_at', -1)
    output = []
    for claim in claims_cursor:
        user = db.users.find_one({'_id': claim['user_id']}, {'name': 1, 'email': 1})
        row = serialize_doc(claim)
        row['user'] = serialize_doc(user)
        output.append(row)
    return jsonify({'claims': output})


@admin_bp.get('/analytics')
@jwt_required(admin_only=True)
def analytics():
    db = get_db()

    total_claims = db.claims.count_documents({})
    flagged_claims = db.claims.count_documents({'status': 'flagged'})
    approved_claims = db.claims.count_documents({'status': 'approved'})
    rejected_claims = db.claims.count_documents({'status': 'rejected'})

    fraud_percentage = round((flagged_claims / total_claims) * 100, 2) if total_claims else 0

    claims_by_status = [
        {'status': 'approved', 'count': approved_claims},
        {'status': 'rejected', 'count': rejected_claims},
        {'status': 'flagged', 'count': flagged_claims},
        {'status': 'submitted', 'count': db.claims.count_documents({'status': 'submitted'})},
    ]

    seven_days_ago = datetime.now(timezone.utc) - timedelta(days=6)
    risk_rows = []
    workers = list(db.users.find({'role': 'worker'}))
    for user in workers:
        risk_data = compute_risk(user, persist_snapshot=False)
        risk_rows.append({
            'name': user['name'],
            'city': user.get('city'),
            'score': risk_data['score'],
        })

    avg_risk = round(sum(item['score'] for item in risk_rows) / len(risk_rows), 2) if risk_rows else 0

    timeline = []
    for i in range(7):
        day_start = seven_days_ago + timedelta(days=i)
        day_end = day_start + timedelta(days=1)
        count = db.claims.count_documents({'created_at': {'$gte': day_start, '$lt': day_end}})
        timeline.append({'day': day_start.strftime('%d %b'), 'claims': count})

    return jsonify({
        'summary': {
            'total_claims': total_claims,
            'flagged_claims': flagged_claims,
            'approved_claims': approved_claims,
            'rejected_claims': rejected_claims,
            'fraud_percentage': fraud_percentage,
            'average_risk': avg_risk,
            'workers_count': len(workers),
        },
        'claims_by_status': claims_by_status,
        'risk_distribution': risk_rows,
        'claims_timeline': timeline,
    })
