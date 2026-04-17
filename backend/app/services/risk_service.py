from datetime import datetime, timedelta, timezone
from bson import ObjectId
import numpy as np

from ..ml.train_models import load_risk_model
from ..utils.db import get_db
from .weather_service import get_weather_aqi_signal

risk_model = load_risk_model()



def _claim_frequency(user_id: ObjectId) -> int:
    db = get_db()
    since = datetime.now(timezone.utc) - timedelta(days=90)
    return db.claims.count_documents({'user_id': user_id, 'created_at': {'$gte': since}})



def compute_risk(user: dict, persist_snapshot: bool = True):
    db = get_db()

    city = user.get('city', 'Delhi')
    weather_signal = get_weather_aqi_signal(city)

    location_variance = float(user.get('location_variance', 20))
    working_hours = float(user.get('working_hours_per_day', 9))
    claim_frequency = float(_claim_frequency(user['_id']))
    disruption_score = float(weather_signal['disruption_score'])

    features = np.array([[location_variance, working_hours, claim_frequency, disruption_score]])
    predicted = float(risk_model.predict(features)[0])
    normalized_score = int(max(0, min(100, round(predicted))))

    payload = {
        'user_id': user['_id'],
        'score': normalized_score,
        'features': {
            'location_variance': location_variance,
            'working_hours': working_hours,
            'claim_frequency': claim_frequency,
            'disruption_score': disruption_score,
        },
        'weather_signal': weather_signal,
        'created_at': datetime.now(timezone.utc),
    }

    if persist_snapshot:
        db.risk_snapshots.insert_one(payload)

    return {
        'score': normalized_score,
        'factors': payload['features'],
        'weather_signal': weather_signal,
    }



def fetch_recent_trend(user_id: ObjectId, days: int = 7):
    db = get_db()
    since = datetime.now(timezone.utc) - timedelta(days=days)
    docs = db.risk_snapshots.find(
        {'user_id': user_id, 'created_at': {'$gte': since}},
        {'score': 1, 'created_at': 1},
    ).sort('created_at', 1)

    trend = []
    for doc in docs:
        created = doc['created_at']
        trend.append({
            'timestamp': created.isoformat(),
            'label': created.strftime('%d %b'),
            'score': doc['score'],
        })
    return trend
