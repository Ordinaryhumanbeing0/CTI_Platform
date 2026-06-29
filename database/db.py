from flask_sqlalchemy import SQLAlchemy
from flask_migrate import Migrate

# Instantiate SQLAlchemy and Migrate.
# These will be initialized with the Flask application in the app factory.
db = SQLAlchemy()
migrate = Migrate()
