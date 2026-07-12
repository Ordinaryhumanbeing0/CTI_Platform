import os
from flask import Flask
from config import Config
from database.db import db, migrate
from routes.main import main_bp
from routes.rss import rss_bp
from routes.cves import cves_bp

def create_app(config_class=Config):
    """
    Application factory for creating and configuring the Flask app.
    """
    app = Flask(__name__)
    
    # Load configuration
    app.config.from_object(config_class)
    
    # Initialize extensions with the app
    db.init_app(app)
    migrate.init_app(app, db)
    
    # Register blueprints
    app.register_blueprint(main_bp)
    app.register_blueprint(rss_bp)
    app.register_blueprint(cves_bp)
    
    # Ensure models are imported so Flask-Migrate detects them
    with app.app_context():
        from database import models  # noqa: F401
        
    # Start background scheduler
    if not app.testing:
        # Prevent running twice in debug mode with Werkzeug reloader
        if os.environ.get("WERKZEUG_RUN_MAIN") == "true" or not app.config.get("DEBUG"):
            from modules.rss.scheduler import start_scheduler
            start_scheduler(app)

    return app

if __name__ == "__main__":
    # Create the application instance
    app = create_app()
    
    # Retrieve host and port from environment or use defaults
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", 5000))
    
    # Run the Flask development server
    app.run(host=host, port=port, debug=app.config["DEBUG"])
