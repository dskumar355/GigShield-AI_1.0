from flask import Flask
from flask_cors import CORS

from .config import Config
from .utils.db import init_db
from .blueprints.auth.routes import auth_bp
from .blueprints.users.routes import users_bp
from .blueprints.risk_engine.routes import risk_bp
from .blueprints.fraud_detection.routes import fraud_bp
from .blueprints.claims.routes import claims_bp
from .blueprints.admin.routes import admin_bp
from .blueprints.notifications.routes import notifications_bp
from .blueprints.payments.routes import payments_bp


def create_app() -> Flask:
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app, resources={r"/api/*": {"origins": app.config['CLIENT_URLS']}})
    init_db(app)

    app.register_blueprint(auth_bp, url_prefix='/api/v1/auth')
    app.register_blueprint(users_bp, url_prefix='/api/v1/users')
    app.register_blueprint(risk_bp, url_prefix='/api/v1/risk-engine')
    app.register_blueprint(fraud_bp, url_prefix='/api/v1/fraud-detection')
    app.register_blueprint(claims_bp, url_prefix='/api/v1/claims')
    app.register_blueprint(admin_bp, url_prefix='/api/v1/admin')
    app.register_blueprint(notifications_bp, url_prefix='/api/v1/notifications')
    app.register_blueprint(payments_bp, url_prefix='/api/v1/payments')

    @app.get('/api/v1/health')
    def health():
        return {
            'status': 'ok',
            'service': 'gigshield-ai-backend'
        }

    return app
