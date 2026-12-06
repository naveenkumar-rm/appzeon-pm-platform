import os

import pytest
from sqlalchemy import text
from fastapi.testclient import TestClient

# Set the test database before importing the application.
os.environ["DB_NAME"] = "appzeon_test_db"

from app.database.connection import (
    Base,
    engine,
    SessionLocal,
    get_db,
)
from app.main import app as fastapi_app
from app.models.user import User, UserRole
from app.core.security import hash_password

import app.models


TEST_PASSWORD = "TestOnlyPassword123!"


@pytest.fixture(scope="session", autouse=True)
def setup_test_database():
    # Prevent accidental testing against the main database.
    if engine.url.database != "appzeon_test_db":
        raise RuntimeError(
            "Unsafe database configuration. Testing stopped."
        )

    with engine.connect() as connection:
        database_name = connection.execute(
            text("SELECT current_database()")
        ).scalar_one()

        if database_name != "appzeon_test_db":
            raise RuntimeError(
                "Connected to an unsafe database."
            )

    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)

    yield

    Base.metadata.drop_all(bind=engine)
    engine.dispose()


@pytest.fixture
def db(setup_test_database):
    session = SessionLocal()

    try:
        yield session
    finally:
        session.rollback()
        session.close()


@pytest.fixture(autouse=True)
def clean_test_data(setup_test_database):
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE TABLE "
                "activity_logs, comments, tasks, "
                "project_members, projects, users "
                "RESTART IDENTITY CASCADE"
            )
        )

    yield


@pytest.fixture
def client(setup_test_database):
    def override_get_db():
        session = SessionLocal()

        try:
            yield session
        finally:
            session.close()

    fastapi_app.dependency_overrides[get_db] = override_get_db

    try:
        with TestClient(fastapi_app) as test_client:
            yield test_client
    finally:
        fastapi_app.dependency_overrides.pop(get_db, None)


@pytest.fixture
def test_users(db, clean_test_data):
    users = {
        "admin": User(
            full_name="Test Admin",
            email="admin@example.com",
            hashed_password=hash_password(TEST_PASSWORD),
            role=UserRole.ADMIN,
            is_active=True,
        ),
        "manager": User(
            full_name="Test Manager",
            email="manager@example.com",
            hashed_password=hash_password(TEST_PASSWORD),
            role=UserRole.PROJECT_MANAGER,
            is_active=True,
        ),
        "developer": User(
            full_name="Test Developer",
            email="developer@example.com",
            hashed_password=hash_password(TEST_PASSWORD),
            role=UserRole.DEVELOPER,
            is_active=True,
        ),
        "developer_two": User(
            full_name="Test Developer Two",
            email="developer2@example.com",
            hashed_password=hash_password(TEST_PASSWORD),
            role=UserRole.DEVELOPER,
            is_active=True,
        ),
    }

    db.add_all(users.values())
    db.commit()

    for user in users.values():
        db.refresh(user)

    return users


@pytest.fixture
def auth_headers(client, test_users):
    def get_headers(role):
        user = test_users[role]

        response = client.post(
            "/api/auth/login",
            json={
                "email": user.email,
                "password": TEST_PASSWORD,
            },
        )

        assert response.status_code == 200, response.text

        token = response.json()["access_token"]

        return {
            "Authorization": f"Bearer {token}"
        }

    return get_headers
