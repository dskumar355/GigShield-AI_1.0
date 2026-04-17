from datetime import datetime, timezone

from flask import Blueprint, jsonify, request, g
from bson import ObjectId

from ...utils.db import get_db
from ...utils.security import hash_password, verify_password
from ...utils.jwt_utils import create_token
from ...utils.decorators import jwt_required
from ...utils.serializers import serialize_doc
from ...services.plan_service import list_plans


auth_bp = Blueprint('auth', __name__)


@auth_bp.post('/register')
def register():
    payload = request.get_json(force=True)
    required = ['name', 'email', 'password', 'monthly_income', 'city']
    missing = [field for field in required if field not in payload]
    if missing:
        return jsonify({'error': f'Missing required fields: {", ".join(missing)}'}), 400

    db = get_db()
    existing = db.users.find_one({'email': payload['email'].strip().lower()})
    if existing:
        return jsonify({'error': 'Email already registered'}), 409

    doc = {
        'name': payload['name'].strip(),
        'email': payload['email'].strip().lower(),
        'password_hash': hash_password(payload['password']),
        'role': payload.get('role', 'worker'),
        'city': payload['city'].strip(),
        'monthly_income': float(payload['monthly_income']),
        'working_hours_per_day': float(payload.get('working_hours_per_day', 9)),
        'location_variance': float(payload.get('location_variance', 20)),
        'active_plan': payload.get('active_plan', 'basic'),
        'disputed_claims_count': 0,
        'created_at': datetime.now(timezone.utc),
    }
    result = db.users.insert_one(doc)

    user = db.users.find_one({'_id': result.inserted_id}, {'password_hash': 0})
    token = create_token(str(result.inserted_id), user['role'])

    return jsonify({
        'user': serialize_doc(user),
        'token': token,
        'plans': list_plans(),
    }), 201


@auth_bp.post('/login')
def login():
    payload = request.get_json(force=True)
    email = payload.get('email', '').strip().lower()
    password = payload.get('password', '')

    if not email or not password:
        return jsonify({'error': 'Email and password are required'}), 400

    db = get_db()
    user = db.users.find_one({'email': email})
    if not user or not verify_password(password, user['password_hash']):
        return jsonify({'error': 'Invalid credentials'}), 401

    token = create_token(str(user['_id']), user['role'])
    return jsonify({
        'token': token,
        'user': serialize_doc({k: v for k, v in user.items() if k != 'password_hash'}),
    })


@auth_bp.get('/me')
@jwt_required()
def me():
    db = get_db()
    user = db.users.find_one({'_id': ObjectId(g.user_id)}, {'password_hash': 0})
    if not user:
        return jsonify({'error': 'User not found'}), 404
    return jsonify({'user': serialize_doc(user)})
