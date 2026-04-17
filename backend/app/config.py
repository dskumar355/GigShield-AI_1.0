import os
from dotenv import load_dotenv

load_dotenv()


class Config:
    MONGO_URI = os.getenv('MONGO_URI') or os.getenv('MONGODB_URI') or 'mongodb://localhost:27017'
    MONGO_DB_NAME = os.getenv('MONGO_DB_NAME', 'gigshield_ai')
    JWT_SECRET = os.getenv('JWT_SECRET', 'dev-secret-change-me')
    JWT_EXP_MINUTES = int(os.getenv('JWT_EXP_MINUTES', '1440'))
    CLIENT_URLS = [
        url.strip()
        for url in os.getenv(
            'CLIENT_URLS',
            'http://localhost:5173,http://127.0.0.1:5173,http://localhost:5174,http://127.0.0.1:5174'
        ).split(',')
        if url.strip()
    ]
    RAZORPAY_KEY_ID = os.getenv('RAZORPAY_KEY_ID', '')
    RAZORPAY_KEY_SECRET = os.getenv('RAZORPAY_KEY_SECRET', '')
