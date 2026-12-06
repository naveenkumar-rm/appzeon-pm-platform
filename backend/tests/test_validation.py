import pytest


pytestmark = pytest.mark.validation


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/users",
        "/api/projects",
        "/api/tasks",
        "/api/activity",
    ],
)
def test_invalid_page_number(
    client, auth_headers, endpoint
):
    response = client.get(
        endpoint,
        headers=auth_headers("admin"),
        params={"page": 0},
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/users",
        "/api/projects",
        "/api/tasks",
        "/api/activity",
    ],
)
def test_invalid_page_size(
    client, auth_headers, endpoint
):
    response = client.get(
        endpoint,
        headers=auth_headers("admin"),
        params={"page_size": 0},
    )

    assert response.status_code == 422


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/users/0",
        "/api/projects/0",
        "/api/tasks/0",
    ],
)
def test_invalid_resource_id(
    client, auth_headers, endpoint
):
    response = client.get(
        endpoint,
        headers=auth_headers("admin"),
    )

    assert response.status_code == 422


def test_invalid_project_status(client, auth_headers):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
        params={"status": "invalid_status"},
    )

    assert response.status_code == 422


def test_invalid_task_priority(client, auth_headers):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("admin"),
        params={"priority": "invalid_priority"},
    )

    assert response.status_code == 422


def test_invalid_task_status(client, auth_headers):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("admin"),
        params={"status": "invalid_status"},
    )

    assert response.status_code == 422


def test_invalid_task_sort(client, auth_headers):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("admin"),
        params={"sort_by": "invalid_sort"},
    )

    assert response.status_code == 422


def test_duplicate_user_email(
    client, auth_headers, test_users
):
    response = client.post(
        "/api/users",
        headers=auth_headers("admin"),
        json={
            "full_name": "Duplicate User",
            "email": test_users["developer"].email,
            "password": "TestPassword123!",
            "role": "developer",
        },
    )

    assert response.status_code == 409


def test_short_user_password(client, auth_headers):
    response = client.post(
        "/api/users",
        headers=auth_headers("admin"),
        json={
            "full_name": "New Test User",
            "email": "newuser@example.com",
            "password": "123",
            "role": "developer",
        },
    )

    assert response.status_code == 422


def test_invalid_user_email(client, auth_headers):
    response = client.post(
        "/api/users",
        headers=auth_headers("admin"),
        json={
            "full_name": "New Test User",
            "email": "invalid-email",
            "password": "TestPassword123!",
            "role": "developer",
        },
    )

    assert response.status_code == 422
