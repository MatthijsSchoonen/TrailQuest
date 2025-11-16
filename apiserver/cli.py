from flask import current_app
from flask.cli import with_appcontext
from models import db, Role, Users
import click
import bcrypt

@click.command("seed")
@with_appcontext
def seed():
    click.echo("🌱 Seeding database...")

    db.drop_all()
    db.create_all()

    admin_role = Role(name="admin")
    user_role = Role(name="user")
    db.session.add_all([admin_role, user_role])
    db.session.commit()

    salt = bcrypt.gensalt()
    password = "test123"
    passwordBytes = password.encode('utf-8')

    admin = Users(
        name="Admin User",
        email="admin@example.com",
        password=bcrypt.hashpw(passwordBytes, salt),
        roleId=admin_role.id
    )
    db.session.add(admin)
    db.session.commit()

    click.echo("✨ Seeding completed!")

def register_cli_commands(app):
    app.cli.add_command(seed)
