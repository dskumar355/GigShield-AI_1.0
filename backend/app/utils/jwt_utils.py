from datetime import datetime, timedelta, timezone
import jwt
from flask import current_app


def create_token(user_id: str, role: str) -> str:
    expires_at = datetime.now(timezone.utc) + timedelta(minutes=current_app.config['JWT_EXP_MINUTES'])
    payload = {
        'sub': user_id,
        'role': role,
        'exp': expires_at,
    }
    return jwt.encode(payload, current_app.config['JWT_SECRET'], algorithm='HS256')


def decode_token(token: str) -> dict:
    return jwt.decode(token, current_app.config['JWT_SECRET'], algorithms=['HS256'])
