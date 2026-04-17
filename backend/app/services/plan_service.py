PLANS = {
    'basic': {
        'name': 'Basic',
        'premium': 99,
        'coverage_limit': 5000,
        'benefits': [
            'Weekly premium freeze option',
            'Standard claim processing',
            'Income safety upto Rs 5,000',
        ],
    },
    'pro': {
        'name': 'Pro',
        'premium': 299,
        'coverage_limit': 20000,
        'benefits': [
            'Priority claim processing',
            'Fraud-fast-track dispute support',
            'Income safety upto Rs 20,000',
            'Dynamic weather disruption coverage',
        ],
    },
}


def get_plan(plan_slug: str, fallback: str | None = 'basic'):
    if plan_slug in PLANS:
        return PLANS[plan_slug]
    if fallback:
        return PLANS[fallback]
    return None


def list_plans():
    return [
        {'slug': slug, **data}
        for slug, data in PLANS.items()
    ]
