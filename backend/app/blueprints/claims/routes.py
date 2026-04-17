from datetime import datetime, timezone

from flask import Blueprint, jsonify, request, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc
from ...services.plan_service import get_plan
from ...services.fraud_service import evaluate_claim
from ...services.notification_service import push_notification, notify_admins


claims_bp = Blueprint('claims', __name__)


# Allow both /claims and /claims/ to avoid redirect noise in browsers.
@claims_bp.post('/', strict_slashes=False)
@jwt_required()
def submit_claim():
    payload = request.get_json(force=True)
    required = ['claim_amount', 'incident_type', 'description']
    missing = [field for field in required if field not in payload]
    if missing:
        return jsonify({'error': f'Missing required fields: {", ".join(missing)}'}), 400

    db = get_db()
    user = db.users.find_one({'_id': ObjectId(g.user_id)})
    if not user:
        return jsonify({'error': 'User not found'}), 404

    plan_slug = user.get('active_plan', 'basic')
    plan = get_plan(plan_slug)

    fraud_result = evaluate_claim(user, payload, plan)
    is_suspicious = fraud_result['is_suspicious']

    claim_amount = round(float(payload['claim_amount']), 2)
    coverage_limit = float(plan['coverage_limit'])
    capped_payout = round(min(claim_amount, coverage_limit), 2)

    status = 'flagged' if is_suspicious else 'submitted'

    claim_doc = {
        'user_id': user['_id'],
        'plan_slug': plan_slug,
        'incident_type': payload['incident_type'],
        'description': payload['description'],
        'claim_amount': claim_amount,
        'coverage_limit': coverage_limit,
        'eligible_payout_cap': capped_payout,
        'payout_amount': 0,
        'status': status,
        'fraud_result': fraud_result,
        'evidence_url': payload.get('evidence_url'),
        'location_mismatch_km': payload.get('location_mismatch_km'),
        'review_notes': None,
        'reviewed_by': None,
        'reviewed_at': None,
        'created_at': datetime.now(timezone.utc),
    }

    inserted = db.claims.insert_one(claim_doc)
    claim = db.claims.find_one({'_id': inserted.inserted_id})

    push_notification(
        user['_id'],
        'claim_submitted',
        'Claim Submitted',
        f"Your claim for Rs {claim_amount} has been submitted and is under review.",
        {'claim_id': str(inserted.inserted_id), 'status': status}
    )

    if is_suspicious:
        notify_admins(
            'fraud_detected',
            'Fraud Alert Raised',
            f"Suspicious claim detected for {user.get('name')} ({user.get('email')}).",
            {
                'claim_id': str(inserted.inserted_id),
                'user_id': str(user['_id']),
                'confidence': fraud_result['confidence'],
            }
        )

    return jsonify({
        'message': 'Claim submitted successfully',
        'claim': serialize_doc(claim),
        'fraud_result': fraud_result,
    }), 201


@claims_bp.get('/', strict_slashes=False)
@jwt_required()
def get_claims():
    db = get_db()
    query = {} if g.role == 'admin' else {'user_id': ObjectId(g.user_id)}
    claims = db.claims.find(query).sort('created_at', -1)
    return jsonify({'claims': [serialize_doc(claim) for claim in claims]})


@claims_bp.put('/<claim_id>/review')
@jwt_required(admin_only=True)
def review_claim(claim_id):
    payload = request.get_json(force=True)
    decision = payload.get('decision')
    notes = payload.get('notes', '')

    if decision not in ['approved', 'rejected']:
        return jsonify({'error': 'Decision must be approved or rejected'}), 400

    db = get_db()
    claim = db.claims.find_one({'_id': ObjectId(claim_id)})
    if not claim:
        return jsonify({'error': 'Claim not found'}), 404

    payout = claim['eligible_payout_cap'] if decision == 'approved' else 0

    db.claims.update_one(
        {'_id': claim['_id']},
        {'$set': {
            'status': decision,
            'payout_amount': payout,
            'review_notes': notes,
            'reviewed_by': ObjectId(g.user_id),
            'reviewed_at': datetime.now(timezone.utc),
        }}
    )

    updated = db.claims.find_one({'_id': claim['_id']})

    push_notification(
        claim['user_id'],
        'claim_reviewed',
        f"Claim {decision.title()}",
        f"Your claim has been {decision}. Payout: Rs {payout}.",
        {'claim_id': claim_id, 'decision': decision, 'payout': payout}
    )

    return jsonify({'message': f'Claim {decision}', 'claim': serialize_doc(updated)})
