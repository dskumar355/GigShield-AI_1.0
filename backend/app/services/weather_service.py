import random

CITY_BASELINES = {
    'delhi': {'aqi': 164, 'rain_prob': 0.22},
    'mumbai': {'aqi': 102, 'rain_prob': 0.48},
    'bengaluru': {'aqi': 88, 'rain_prob': 0.37},
    'hyderabad': {'aqi': 95, 'rain_prob': 0.26},
    'pune': {'aqi': 90, 'rain_prob': 0.31},
}


def get_weather_aqi_signal(city: str | None):
    city_key = (city or 'delhi').strip().lower()
    baseline = CITY_BASELINES.get(city_key, {'aqi': 110, 'rain_prob': 0.30})

    aqi = max(40, int(random.gauss(baseline['aqi'], 15)))
    rain_prob = min(0.95, max(0.01, baseline['rain_prob'] + random.uniform(-0.12, 0.12)))

    disruption_score = min(100, int((aqi * 0.35) + (rain_prob * 100 * 0.65)))

    return {
        'city': city_key.title(),
        'aqi': aqi,
        'rain_probability': round(rain_prob, 2),
        'disruption_score': disruption_score,
    }
