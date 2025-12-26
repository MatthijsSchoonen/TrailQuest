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

    user = Users.query.filter_by(email=new_user.email).first()
    if user:
        return jsonify({"message": "email already taken"}), 409

    db.session.add(new_user)
    db.session.commit()
    return jsonify({"message": "User created"}), 201



@users_bp.route("/users/login", methods=["POST"])
def login_user():
    data = request.json
    if not data or "email" not in data or "password" not in data:
        return jsonify({"succes": False, "message": "Email and password required"}), 400

    email = data["email"]
    password = data["password"].encode('utf-8')

    user = Users.query.filter_by(email=email).first()
    if not user:
        return jsonify({"succes": False, "message": "Invalid credentials"}), 401

    stored_password = user.password
    if isinstance(stored_password, str):
        stored_password = stored_password.encode('utf-8')

    try:
        if bcrypt.checkpw(password, stored_password):
            return jsonify({"succes": True, "userId": user.id, "Name": user.name, "roleId": user.roleId}), 200
    except Exception:
        pass

    return jsonify({"succes": False, "message": "Invalid credentials"}), 401
