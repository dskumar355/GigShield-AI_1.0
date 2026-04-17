import base64
import hashlib
import hmac
import json
from datetime import datetime, timezone
from urllib import request as urlrequest
from urllib.error import HTTPError, URLError

from bson import ObjectId
from flask import Blueprint, current_app, g, jsonify, request

from ...services.plan_service import get_plan
from ...utils.db import get_db
from ...utils.decorators import jwt_required


payments_bp = Blueprint('payments', __name__)


def _razorpay_auth_header() -> str:
    key_id = current_app.config['RAZORPAY_KEY_ID']
    key_secret = current_app.config['RAZORPAY_KEY_SECRET']
    token = base64.b64encode(f'{key_id}:{key_secret}'.encode('utf-8')).decode('utf-8')
    return f'Basic {token}'


@payments_bp.post('/create-order')
@jwt_required()
def create_order():
    key_id = current_app.config['RAZORPAY_KEY_ID']
    key_secret = current_app.config['RAZORPAY_KEY_SECRET']
    if not key_id or not key_secret:
        return jsonify({'error': 'Razorpay keys are not configured on server'}), 500

    payload = request.get_json(force=True) or {}
    plan_slug = payload.get('plan_slug')
    plan = get_plan(plan_slug, fallback=None)
    if not plan:
        return jsonify({'error': 'Invalid plan'}), 400

    amount_rupees = float(plan['premium'])
    amount_paise = int(round(amount_rupees * 100))
    order_payload = {
        'amount': amount_paise,
        'currency': 'INR',
        'receipt': f'plan_{plan_slug}_{str(g.user_id)[-6:]}',
        'notes': {
            'plan_slug': plan_slug,
            'user_id': str(g.user_id),
        },
    }

    req = urlrequest.Request(
        url='https://api.razorpay.com/v1/orders',
        method='POST',
        data=json.dumps(order_payload).encode('utf-8'),
        headers={
            'Content-Type': 'application/json',
            'Authorization': _razorpay_auth_header(),
        },
    )

    try:
        with urlrequest.urlopen(req, timeout=15) as resp:
            order_data = json.loads(resp.read().decode('utf-8'))
    except HTTPError as err:
        detail = err.read().decode('utf-8') if err.fp else str(err)
        return jsonify({'error': f'Razorpay order creation failed: {detail}'}), 502
    except URLError:
        return jsonify({'error': 'Unable to reach Razorpay API'}), 502

    return jsonify({
        'key_id': key_id,
        'order_id': order_data.get('id'),
        'currency': order_data.get('currency', 'INR'),
        'amount': order_data.get('amount', amount_paise),
        'plan': {
            'slug': plan_slug,
            'name': plan['name'],
            'premium': amount_rupees,
        },
    })


@payments_bp.post('/verify')
@jwt_required()
def verify_payment():
    key_secret = current_app.config['RAZORPAY_KEY_SECRET']
    if not key_secret:
        return jsonify({'error': 'Razorpay secret is not configured on server'}), 500

    payload = request.get_json(force=True) or {}
    order_id = payload.get('razorpay_order_id', '')
    payment_id = payload.get('razorpay_payment_id', '')
    signature = payload.get('razorpay_signature', '')
    plan_slug = payload.get('plan_slug')

    if not order_id or not payment_id or not signature or not plan_slug:
        return jsonify({'error': 'Missing required payment verification fields'}), 400

    plan = get_plan(plan_slug, fallback=None)
    if not plan:
        return jsonify({'error': 'Invalid plan'}), 400

    signed_payload = f'{order_id}|{payment_id}'.encode('utf-8')
    digest = hmac.new(key_secret.encode('utf-8'), signed_payload, hashlib.sha256).hexdigest()
    if not hmac.compare_digest(digest, signature):
        return jsonify({'error': 'Invalid Razorpay signature'}), 400

    db = get_db()
    db.users.update_one(
        {'_id': ObjectId(g.user_id)},
        {'$set': {'active_plan': plan_slug, 'updated_at': datetime.now(timezone.utc)}}
    )

    return jsonify({
        'message': 'Payment verified and plan updated',
        'active_plan': {'slug': plan_slug, **plan},
    })
