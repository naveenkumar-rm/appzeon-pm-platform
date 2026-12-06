import pytest


pytestmark = pytest.mark.rbac


@pytest.mark.parametrize(
    "endpoint",
    [
        "/api/users",
        "/api/projects",
        "/api/tasks",
        "/api/dashboard",
        "/api/activity",
    ],
)
def test_unauthenticated_access(client, endpoint):
    response = client.get(endpoint)

    assert response.status_code == 401


def test_admin_can_list_users(client, auth_headers):
    response = client.get(
        "/api/users",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 4


@pytest.mark.parametrize(
    "role",
    ["manager", "developer"],
)
def test_non_admin_cannot_list_users(
    client, auth_headers, role
):
    response = client.get(
        "/api/users",
        headers=auth_headers(role),
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["manager", "developer"],
)
def test_non_admin_cannot_create_users(
    client, auth_headers, role
):
    response = client.post(
        "/api/users",
        headers=auth_headers(role),
        json={
            "full_name": "Unauthorized User",
            "email": "newuser@example.com",
            "password": "TestPassword123!",
            "role": "developer",
        },
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["manager", "developer"],
)
def test_non_admin_cannot_create_projects(
    client, auth_headers, role
):
    response = client.post(
        "/api/projects",
        headers=auth_headers(role),
        json={
            "name": "Unauthorized Project",
            "description": "RBAC test project",
        },
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["manager", "developer"],
)
def test_non_admin_cannot_delete_projects(
    client, auth_headers, role
):
    response = client.delete(
        "/api/projects/1",
        headers=auth_headers(role),
    )

    assert response.status_code == 403


def test_developer_cannot_create_tasks(
    client, auth_headers
):
    response = client.post(
        "/api/tasks",
        headers=auth_headers("developer"),
        json={
            "title": "Unauthorized Task",
            "project_id": 1,
            "priority": "medium",
        },
    )

    assert response.status_code == 403


def test_developer_cannot_delete_tasks(
    client, auth_headers
):
    response = client.delete(
        "/api/tasks/1",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 403


@pytest.mark.parametrize(
    "role",
    ["admin", "manager", "developer"],
)
def test_all_roles_can_access_dashboard(
    client, auth_headers, role
):
    response = client.get(
        "/api/dashboard",
        headers=auth_headers(role),
    )

    assert response.status_code == 200

    expected_role = (
        "project_manager" if role == "manager" else role
    )

    assert response.json()["role"] == expected_role


@pytest.mark.parametrize(
    "role",
    ["admin", "manager", "developer"],
)
def test_all_roles_can_list_projects(
    client, auth_headers, role
):
    response = client.get(
        "/api/projects",
        headers=auth_headers(role),
    )

    assert response.status_code == 200


@pytest.mark.parametrize(
    "role",
    ["admin", "manager", "developer"],
)
def test_all_roles_can_list_tasks(
    client, auth_headers, role
):
    response = client.get(
        "/api/tasks",
        headers=auth_headers(role),
    )

    assert response.status_code == 200


@pytest.mark.parametrize(
    "role",
    ["admin", "manager"],
)
def test_non_developer_cannot_update_progress(
    client, auth_headers, role
):
    response = client.patch(
        "/api/tasks/1/progress",
        headers=auth_headers(role),
        json={"progress": 50},
    )

    assert response.status_code == 403


def test_developer_cannot_review_task(
    client, auth_headers
):
    response = client.post(
        "/api/tasks/1/review",
        headers=auth_headers("developer"),
        json={"approved": True},
    )

    assert response.status_code == 403
