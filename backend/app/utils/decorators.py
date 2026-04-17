from functools import wraps
from flask import request, jsonify, g
import jwt

from .jwt_utils import decode_token


def jwt_required(admin_only: bool = False):
    def decorator(fn):
        @wraps(fn)
        def wrapper(*args, **kwargs):
            auth_header = request.headers.get('Authorization', '')
            if not auth_header.startswith('Bearer '):
                return jsonify({'error': 'Missing bearer token'}), 401

            token = auth_header.split(' ', 1)[1]
            try:
                payload = decode_token(token)
            except jwt.ExpiredSignatureError:
                return jsonify({'error': 'Token expired'}), 401
            except jwt.InvalidTokenError:
                return jsonify({'error': 'Invalid token'}), 401

            g.user_id = payload.get('sub')
            g.role = payload.get('role')

            if admin_only and g.role != 'admin':
                return jsonify({'error': 'Admin access required'}), 403

            return fn(*args, **kwargs)

        return wrapper

    return decorator
