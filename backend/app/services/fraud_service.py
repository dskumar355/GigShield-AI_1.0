from datetime import datetime, timedelta, timezone
from bson import ObjectId
import numpy as np

from ..ml.train_models import load_fraud_model
from ..utils.db import get_db

fraud_model = load_fraud_model()


def _as_utc(dt: datetime) -> datetime:
    # Mongo seed data may contain naive datetimes; normalize before arithmetic.
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _days_between(start: datetime, end: datetime) -> int:
    return max(1, (_as_utc(end) - _as_utc(start)).days)


def evaluate_claim(user: dict, claim_input: dict, plan: dict):
    db = get_db()
    now = datetime.now(timezone.utc)
    user_id = user['_id']

    claim_amount = float(claim_input['claim_amount'])
    monthly_income = float(user.get('monthly_income', 0))
    coverage_limit = float(plan['coverage_limit'])
    account_age_days = _days_between(user.get('created_at', now), now)

    claims_30d = db.claims.count_documents({
        'user_id': user_id,
        'created_at': {'$gte': now - timedelta(days=30)}
    })
    claims_7d_same_amount = db.claims.count_documents({
        'user_id': user_id,
        'claim_amount': {'$gte': claim_amount * 0.95, '$lte': claim_amount * 1.05},
        'created_at': {'$gte': now - timedelta(days=7)}
    })

    user_working_hours = float(user.get('working_hours_per_day', 9))
    filed_hour = now.hour
    work_end_estimate = int(min(23, round(7 + user_working_hours)))
    is_off_hour = filed_hour < 5 or filed_hour > work_end_estimate + 2

    location_variance = float(user.get('location_variance', 20))
    location_mismatch_km = float(claim_input.get('location_mismatch_km', location_variance * 0.8))
    missing_evidence = not bool(claim_input.get('evidence_url'))
    high_dispute_history = int(user.get('disputed_claims_count', 0)) >= 2

    rules_triggered = []

    if claim_amount > coverage_limit:
        rules_triggered.append('Claim amount exceeds policy coverage limit.')
    if monthly_income > 0 and claim_amount > monthly_income * 0.8:
        rules_triggered.append('Claim amount is unusually high versus monthly income.')
    if claims_30d >= 3:
        rules_triggered.append('High claim frequency in last 30 days.')
    if is_off_hour:
        rules_triggered.append('Claim filed during unusual off-working hours.')
    if location_mismatch_km >= 40:
        rules_triggered.append('Incident location mismatch appears too high.')
    if claims_7d_same_amount >= 1:
        rules_triggered.append('Potential duplicate claim pattern detected within 7 days.')
    if account_age_days <= 14 and claim_amount > 1500:
        rules_triggered.append('New account submitted a relatively large claim very early.')
    if missing_evidence:
        rules_triggered.append('Claim submitted without evidence attachment.')
    if high_dispute_history:
        rules_triggered.append('User has repeated prior disputed claims.')

    amount_ratio = 0 if monthly_income <= 0 else claim_amount / monthly_income
    feature_vector = np.array([[amount_ratio, location_mismatch_km, claims_30d, account_age_days, filed_hour]])
    anomaly_prediction = int(fraud_model.predict(feature_vector)[0])
    anomaly_score = float(fraud_model.decision_function(feature_vector)[0])
    anomaly_flagged = anomaly_prediction == -1

    rule_score = len(rules_triggered)
    suspicious = anomaly_flagged or rule_score >= 2
    confidence = min(0.99, round((rule_score * 0.12) + (0.45 if anomaly_flagged else 0.1), 2))

    return {
        'is_suspicious': suspicious,
        'rules_triggered': rules_triggered,
        'rule_score': rule_score,
        'anomaly_flagged': anomaly_flagged,
        'anomaly_score': round(anomaly_score, 4),
        'confidence': confidence,
        'signals': {
            'claims_30d': claims_30d,
            'location_mismatch_km': round(location_mismatch_km, 2),
            'filed_hour': filed_hour,
            'amount_ratio': round(amount_ratio, 2),
            'account_age_days': account_age_days,
        },
    }
