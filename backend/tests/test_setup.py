from sqlalchemy import text


def test_database_connection(db):
    result = db.execute(
        text("SELECT current_database()")
    ).scalar_one()

    assert result == "appzeon_test_db"


def test_application_running(client):
    response = client.get("/")

    assert response.status_code == 200
    assert response.json()["status"] == "success"


def test_database_health(client):
    response = client.get("/health/db")

    assert response.status_code == 200
    assert response.json()["database"] == "connected"


def test_users_created(test_users):
    assert len(test_users) == 4

    for user in test_users.values():
        assert user.id is not None
        assert user.is_active is True


def test_admin_token(client, auth_headers):
    response = client.get(
        "/api/auth/me",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["role"] == "admin"
