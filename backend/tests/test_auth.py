import pytest

from tests.conftest import TEST_PASSWORD
from app.core.security import (
    hash_password,
    verify_password,
    create_access_token,
    decode_access_token,
)


pytestmark = pytest.mark.auth


@pytest.mark.parametrize(
    "role,expected_role",
    [
        ("admin", "admin"),
        ("manager", "project_manager"),
        ("developer", "developer"),
    ],
)
def test_valid_login(client, test_users, role, expected_role):
    response = client.post(
        "/api/auth/login",
        json={
            "email": test_users[role].email,
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert "access_token" in data
    assert data["token_type"] == "bearer"

    me = client.get(
        "/api/auth/me",
        headers={
            "Authorization": f"Bearer {data['access_token']}"
        },
    )

    assert me.status_code == 200
    assert me.json()["role"] == expected_role


def test_invalid_password(client, test_users):
    response = client.post(
        "/api/auth/login",
        json={
            "email": test_users["admin"].email,
            "password": "IncorrectPassword123!",
        },
    )

    assert response.status_code == 401


def test_unknown_email(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "unknown@example.com",
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 401


def test_invalid_email_format(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "invalid-email",
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 422


def test_empty_password(client):
    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin@example.com",
            "password": "",
        },
    )

    assert response.status_code == 422


def test_missing_credentials(client):
    response = client.post(
        "/api/auth/login",
        json={},
    )

    assert response.status_code == 422


def test_inactive_user_login(client, db, test_users):
    user = test_users["developer"]

    user.is_active = False
    db.commit()

    response = client.post(
        "/api/auth/login",
        json={
            "email": user.email,
            "password": TEST_PASSWORD,
        },
    )

    assert response.status_code == 401


def test_missing_token(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401


def test_invalid_token(client):
    response = client.get(
        "/api/auth/me",
        headers={
            "Authorization": "Bearer invalid-token"
        },
    )

    assert response.status_code == 401


def test_current_user_profile(client, auth_headers):
    response = client.get(
        "/api/auth/me",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 200

    data = response.json()

    assert data["email"] == "developer@example.com"
    assert data["role"] == "developer"
    assert "hashed_password" not in data
    assert "password" not in data


def test_password_hashing():
    hashed = hash_password(TEST_PASSWORD)

    assert hashed != TEST_PASSWORD
    assert verify_password(TEST_PASSWORD, hashed)
    assert not verify_password("wrong-password", hashed)


def test_jwt_token_generation():
    token = create_access_token(1)

    payload = decode_access_token(token)

    assert payload is not None
    assert payload["sub"] == "1"
    assert payload["type"] == "access"
    assert payload["exp"] > payload["iat"]


def test_invalid_jwt_decoding():
    assert decode_access_token("invalid-token") is None
