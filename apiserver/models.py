from flask_sqlalchemy import SQLAlchemy

db = SQLAlchemy()


class Role(db.Model):
    __tablename__ = "role"
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String)


class Users(db.Model):
    __tablename__ = "users"
    id = db.Column(db.Integer, primary_key=True)
    roleId = db.Column(db.Integer, db.ForeignKey("role.id"))
    name = db.Column(db.String)
    email = db.Column(db.String, unique=True)
    password = db.Column(db.String)

    role = db.relationship("Role", backref="users")


class PasswordReset(db.Model):
    __tablename__ = "passwordReset"
    id = db.Column(db.Integer, primary_key=True)
    userId = db.Column(db.Integer, db.ForeignKey("users.id"))
    code = db.Column(db.String)
    createdAt = db.Column(db.DateTime)

    user = db.relationship("Users")


class Route(db.Model):
    __tablename__ = "route"
    id = db.Column(db.Integer, primary_key=True)
    userId = db.Column(db.Integer, db.ForeignKey("users.id"))
    name = db.Column(db.String)
    shareCode = db.Column(db.String)
    startingLongitude = db.Column(db.Float)
    startingLangitude = db.Column(db.Float)

    user = db.relationship("Users")


class UserRoutes(db.Model):
    __tablename__ = "userRoutes"
    id = db.Column(db.Integer, primary_key=True)
    userId = db.Column(db.Integer, db.ForeignKey("users.id"))
    routeId = db.Column(db.Integer, db.ForeignKey("route.id"))
    score = db.Column(db.Integer)

    route = db.relationship("Route")
    user = db.relationship("Users")


class Questions(db.Model):
    __tablename__ = "questions"
    id = db.Column(db.Integer, primary_key=True)
    userId = db.Column(db.Integer, db.ForeignKey("users.id"))
    question = db.Column(db.String)
    answer = db.Column(db.String)
    isMultiplechoice = db.Column(db.Boolean)

    user = db.relationship("Users")


class RoutePoints(db.Model):
    __tablename__ = "routePoints"
    id = db.Column(db.Integer, primary_key=True)
    questionId = db.Column(db.Integer, db.ForeignKey("questions.id"))
    routeId = db.Column(db.Integer, db.ForeignKey("route.id"))
    longitude = db.Column(db.Float)
    latitude = db.Column(db.Float)

    route = db.relationship("Route")
    question = db.relationship("Questions")


class MultipleChoiceAnswers(db.Model):
    __tablename__ = "multipleChoiceAnswers"
    id = db.Column(db.Integer, primary_key=True)
    questionId = db.Column(db.Integer, db.ForeignKey("questions.id"))
    optionA = db.Column(db.String)
    optionB = db.Column(db.String)
    optionC = db.Column(db.String)
    optionD = db.Column(db.String)

    question = db.relationship("Questions")
