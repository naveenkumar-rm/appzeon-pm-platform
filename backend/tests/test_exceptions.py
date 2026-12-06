import pytest

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.exc import IntegrityError, SQLAlchemyError

from app.core.exceptions import register_exception_handlers


@pytest.fixture
def error_client():
    app = FastAPI()
    register_exception_handlers(app)

    @app.get("/unexpected")
    def unexpected():
        raise RuntimeError("Sensitive internal information")

    @app.get("/database")
    def database():
        raise SQLAlchemyError("Sensitive database information")

    @app.get("/integrity")
    def integrity():
        raise IntegrityError(
            "Sensitive SQL statement",
            {},
            Exception("Constraint violation"),
        )

    with TestClient(
        app,
        raise_server_exceptions=False,
    ) as client:
        yield client


def test_unexpected_error_is_sanitized(error_client):
    response = error_client.get("/unexpected")

    assert response.status_code == 500
    assert response.json()["detail"] == (
        "An unexpected server error occurred."
    )
    assert "Sensitive" not in response.text


def test_database_error_is_sanitized(error_client):
    response = error_client.get("/database")

    assert response.status_code == 500
    assert "Sensitive" not in response.text


def test_integrity_error_is_sanitized(error_client):
    response = error_client.get("/integrity")

    assert response.status_code == 409
    assert "Sensitive" not in response.text


def test_validation_does_not_expose_password(client):
    password = "x" * 129

    response = client.post(
        "/api/auth/login",
        json={
            "email": "admin@example.com",
            "password": password,
        },
    )

    assert response.status_code == 422
    assert password not in response.text

    for error in response.json()["detail"]:
        assert "input" not in error
        assert "ctx" not in error


def test_authentication_error_preserves_headers(client):
    response = client.get("/api/auth/me")

    assert response.status_code == 401
    assert response.headers.get(
        "www-authenticate"
    ) == "Bearer"


def test_unknown_endpoint(client):
    response = client.get("/api/unknown-endpoint")

    assert response.status_code == 404
    assert "detail" in response.json()
