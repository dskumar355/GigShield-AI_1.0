from datetime import datetime, timedelta, timezone
import os
from random import choice, randint, uniform

from pymongo import MongoClient
from werkzeug.security import generate_password_hash


MONGO_URI = os.getenv('MONGO_URI', 'mongodb://localhost:27017')
DB_NAME = os.getenv('MONGO_DB_NAME', 'gigshield_ai')


if __name__ == '__main__':
    client = MongoClient(MONGO_URI)
    db = client[DB_NAME]

    db.users.delete_many({})
    db.claims.delete_many({})
    db.notifications.delete_many({})
    db.risk_snapshots.delete_many({})

    now = datetime.now(timezone.utc)

    admin_id = db.users.insert_one({
        'name': 'Platform Admin',
        'email': 'admin@gigshield.ai',
        'password_hash': generate_password_hash('Admin@123'),
        'role': 'admin',
        'city': 'Delhi',
        'monthly_income': 120000,
        'working_hours_per_day': 8,
        'location_variance': 12,
        'active_plan': 'pro',
        'disputed_claims_count': 0,
        'created_at': now - timedelta(days=365),
    }).inserted_id

    demo_workers = [
        ('Aman Verma', 'aman@gigshield.ai', 'Delhi', 38000, 12, 28, 'pro'),
        ('Riya Das', 'riya@gigshield.ai', 'Mumbai', 26000, 10, 20, 'basic'),
        ('Zubin Khan', 'zubin@gigshield.ai', 'Bengaluru', 42000, 11, 18, 'pro'),
        ('Maya Iyer', 'maya@gigshield.ai', 'Hyderabad', 24000, 9, 26, 'basic'),
    ]

    worker_ids = []
    for name, email, city, income, hours, variance, plan in demo_workers:
        worker_id = db.users.insert_one({
            'name': name,
            'email': email,
            'password_hash': generate_password_hash('Worker@123'),
            'role': 'worker',
            'city': city,
            'monthly_income': income,
            'working_hours_per_day': hours,
            'location_variance': variance,
            'active_plan': plan,
            'disputed_claims_count': randint(0, 2),
            'created_at': now - timedelta(days=randint(30, 280)),
        }).inserted_id
        worker_ids.append(worker_id)

    statuses = ['approved', 'rejected', 'flagged', 'submitted']
    incident_types = ['accident', 'device_damage', 'medical', 'theft', 'weather_disruption']

    for _ in range(24):
        user_id = choice(worker_ids)
        amount = round(uniform(800, 18000), 2)
        coverage = 20000 if randint(0, 1) else 5000
        status = choice(statuses)
        payout = min(amount, coverage) if status == 'approved' else 0
        created_at = now - timedelta(days=randint(0, 21))

        db.claims.insert_one({
            'user_id': user_id,
            'plan_slug': 'pro' if coverage == 20000 else 'basic',
            'incident_type': choice(incident_types),
            'description': 'Demo seeded claim for dashboard visualization.',
            'claim_amount': amount,
            'coverage_limit': coverage,
            'eligible_payout_cap': min(amount, coverage),
            'payout_amount': payout,
            'status': status,
            'fraud_result': {
                'is_suspicious': status == 'flagged',
                'rules_triggered': ['Seeded anomaly pattern'] if status == 'flagged' else [],
                'rule_score': 2 if status == 'flagged' else 0,
                'anomaly_flagged': status == 'flagged',
                'anomaly_score': -0.07 if status == 'flagged' else 0.11,
                'confidence': 0.72 if status == 'flagged' else 0.13,
                'signals': {'claims_30d': randint(0, 5)},
            },
            'evidence_url': 'https://example.com/evidence/sample',
            'location_mismatch_km': round(uniform(2, 78), 2),
            'review_notes': None,
            'reviewed_by': admin_id if status in ['approved', 'rejected'] else None,
            'reviewed_at': created_at if status in ['approved', 'rejected'] else None,
            'created_at': created_at,
        })

    for worker_id in worker_ids:
        db.notifications.insert_one({
            'user_id': worker_id,
            'event_type': 'claim_submitted',
            'title': 'Claim Submitted',
            'message': 'Your latest claim is being evaluated by GigShield AI.',
            'metadata': {},
            'is_read': False,
            'created_at': now - timedelta(hours=randint(1, 72)),
        })

    print('Seed complete.')
    print('Admin login: admin@gigshield.ai / Admin@123')
    print('Worker login: aman@gigshield.ai / Worker@123')
