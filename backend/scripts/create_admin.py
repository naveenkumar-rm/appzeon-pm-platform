
from getpass import getpass

from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from pydantic import EmailStr, TypeAdapter, ValidationError

from app.database.connection import SessionLocal
from app.models.user import User, UserRole
from app.core.security import hash_password


def create_admin():

    print("APPZEON - Create Administrator")
    print("-" * 35)

    full_name = input("Full name: ").strip()
    email = input("Email: ").strip().lower()

    if not full_name or len(full_name) > 150:
        print("Enter a valid full name.")
        return

    try:
        email = TypeAdapter(EmailStr).validate_python(email)
    except ValidationError:
        print("Invalid email address.")
        return

    if len(email) > 255:
        print("Email address is too long.")
        return

    password = getpass("Password: ")
    confirm_password = getpass("Confirm password: ")

    if password != confirm_password:
        print("Passwords do not match.")
        return

    if not 12 <= len(password) <= 128:
        print("Password must contain 12 to 128 characters.")
        return

    with SessionLocal() as db:

        existing_user = db.scalar(
            select(User).where(User.email == email)
        )

        if existing_user:
            print("A user with this email already exists.")
            return

        admin = User(
            full_name=full_name,
            email=email,
            hashed_password=hash_password(password),
            role=UserRole.ADMIN,
            is_active=True,
        )

        try:
            db.add(admin)
            db.commit()
            db.refresh(admin)

            print("\nADMIN CREATED SUCCESSFULLY")
            print("User ID:", admin.id)
            print("Name:", admin.full_name)
            print("Email:", admin.email)
            print("Role:", admin.role.value)

        except IntegrityError:
            db.rollback()
            print("Unable to create admin. Email may already exist.")


if __name__ == "__main__":
    create_admin()
