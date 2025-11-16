from flask import Flask
from flask_cors import CORS
from config import Config
from models import db
from routes.users import users_bp
from cli import register_cli_commands

def create_app():
    app = Flask(__name__)
    app.config.from_object(Config)

    CORS(app)
    db.init_app(app)

    with app.app_context():
        db.create_all()

    register_cli_commands(app)
    app.register_blueprint(users_bp)

    @app.route("/")
    def home():
        return {"message": "API is running"}

    return app


if __name__ == "__main__":
    app = create_app()
    app.run(debug=True)
