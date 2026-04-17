def evaluate_affordability(monthly_income: float, premium: float):
    if monthly_income <= 0:
        return {
            'status': 'not_recommended',
            'ratio': None,
            'message': 'Monthly income is not available to evaluate affordability.'
        }

    ratio = premium / monthly_income

    if ratio <= 0.03:
        status = 'affordable'
    elif ratio <= 0.08:
        status = 'risky'
    else:
        status = 'not_recommended'

    return {
        'status': status,
        'ratio': round(ratio, 4),
        'message': {
            'affordable': 'Premium fits comfortably within your monthly income.',
            'risky': 'Premium is moderately high; continue only if claims need is frequent.',
            'not_recommended': 'Premium is high relative to income. Consider a lower plan.',
        }[status]
    }
