from flask import Blueprint, request, jsonify
from models import db, Users
import bcrypt

users_bp = Blueprint("users", __name__)

@users_bp.route("/users", methods=["GET"])
def get_users():
    users = Users.query.all()
    return jsonify([{"id": u.id, "email": u.email, "name": u.name} for u in users])


@users_bp.route("/users", methods=["POST"])
def create_user():
    data = request.json
    password = data["password"].encode('utf-8')

    salt = bcrypt.gensalt()
    new_user = Users(
        name=data["name"],
        email=data["email"],
        password=bcrypt.hashpw(password, salt), 
        roleId=data["roleId"]
    )
    db.session.add(new_user)
    db.session.commit()
    return jsonify({"message": "User created"}), 201


#  bcrypt.checkpw(user_input_password, stored_hashed_password)
