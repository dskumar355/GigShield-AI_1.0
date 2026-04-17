from pathlib import Path

import joblib
import numpy as np
from sklearn.ensemble import IsolationForest, RandomForestRegressor

ARTIFACT_DIR = Path(__file__).resolve().parent / 'artifacts'
RISK_MODEL_PATH = ARTIFACT_DIR / 'risk_model.pkl'
FRAUD_MODEL_PATH = ARTIFACT_DIR / 'fraud_model.pkl'



def _build_risk_model():
    rng = np.random.default_rng(42)
    rows = 3500

    location_variance = np.clip(rng.normal(22, 11, rows), 0, 100)
    working_hours = np.clip(rng.normal(10, 3.2, rows), 1, 18)
    claim_frequency = np.clip(rng.poisson(1.6, rows), 0, 9)
    disruption_score = np.clip(rng.normal(42, 20, rows), 0, 100)

    risk_raw = (
        (0.33 * location_variance) +
        (0.21 * (working_hours * 5.5)) +
        (0.31 * (claim_frequency * 11.5)) +
        (0.15 * disruption_score) +
        rng.normal(0, 5, rows)
    )
    risk_target = np.clip(risk_raw, 0, 100)

    model = RandomForestRegressor(
        n_estimators=260,
        max_depth=12,
        min_samples_leaf=2,
        random_state=42,
    )
    features = np.column_stack([
        location_variance,
        working_hours,
        claim_frequency,
        disruption_score,
    ])
    model.fit(features, risk_target)
    return model



def _build_fraud_model():
    rng = np.random.default_rng(99)
    rows = 4200

    amount_ratio = np.clip(rng.normal(0.22, 0.18, rows), 0, 1.2)
    distance_deviation = np.clip(rng.normal(12, 11, rows), 0, 100)
    claims_30d = np.clip(rng.poisson(0.9, rows), 0, 10)
    account_age_days = np.clip(rng.normal(240, 180, rows), 1, 1500)
    event_hour = np.clip(rng.integers(0, 24, rows), 0, 23)

    anomalies = rng.choice(rows, size=round(rows * 0.09), replace=False)
    amount_ratio[anomalies] = np.clip(amount_ratio[anomalies] + rng.uniform(0.7, 1.4, len(anomalies)), 0, 2.2)
    distance_deviation[anomalies] = np.clip(distance_deviation[anomalies] + rng.uniform(35, 80, len(anomalies)), 0, 200)
    claims_30d[anomalies] = np.clip(claims_30d[anomalies] + rng.integers(3, 8, len(anomalies)), 0, 20)
    account_age_days[anomalies] = np.clip(account_age_days[anomalies] - rng.uniform(0, 20, len(anomalies)), 1, 1500)

    model = IsolationForest(
        n_estimators=240,
        contamination=0.11,
        random_state=42,
    )
    features = np.column_stack([
        amount_ratio,
        distance_deviation,
        claims_30d,
        account_age_days,
        event_hour,
    ])
    model.fit(features)
    return model



def ensure_models():
    ARTIFACT_DIR.mkdir(parents=True, exist_ok=True)

    if not RISK_MODEL_PATH.exists():
        risk_model = _build_risk_model()
        joblib.dump(risk_model, RISK_MODEL_PATH)

    if not FRAUD_MODEL_PATH.exists():
        fraud_model = _build_fraud_model()
        joblib.dump(fraud_model, FRAUD_MODEL_PATH)



def load_risk_model():
    ensure_models()
    return joblib.load(RISK_MODEL_PATH)



def load_fraud_model():
    ensure_models()
    return joblib.load(FRAUD_MODEL_PATH)
