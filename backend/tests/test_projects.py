import pytest


pytestmark = pytest.mark.projects


@pytest.fixture
def project(client, auth_headers, test_users):
    response = client.post(
        "/api/projects",
        headers=auth_headers("admin"),
        json={
            "name": "Test E-Commerce Project",
            "description": "Automated project testing",
            "manager_id": test_users["manager"].id,
            "status": "planned",
            "start_date": "2026-12-01",
            "deadline": "2026-12-31",
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_create_project(project, test_users):
    assert project["id"] is not None
    assert project["name"] == "Test E-Commerce Project"
    assert project["status"] == "planned"
    assert project["manager_id"] == test_users["manager"].id


def test_get_project(client, auth_headers, project):
    response = client.get(
        f"/api/projects/{project['id']}",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["id"] == project["id"]


def test_list_projects(client, auth_headers, project):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_update_project(client, auth_headers, project):
    response = client.patch(
        f"/api/projects/{project['id']}",
        headers=auth_headers("admin"),
        json={
            "name": "Updated Test Project",
            "status": "in_progress",
        },
    )

    assert response.status_code == 200
    assert response.json()["name"] == "Updated Test Project"
    assert response.json()["status"] == "in_progress"


def test_delete_project(client, auth_headers, project):
    headers = auth_headers("admin")

    response = client.delete(
        f"/api/projects/{project['id']}",
        headers=headers,
    )

    assert response.status_code == 204

    response = client.get(
        f"/api/projects/{project['id']}",
        headers=headers,
    )

    assert response.status_code == 404


def test_project_not_found(client, auth_headers):
    response = client.get(
        "/api/projects/999999",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 404


def test_project_search(client, auth_headers, project):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
        params={"search": "E-Commerce"},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_project_search_no_results(
    client, auth_headers, project
):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
        params={"search": "Nonexistent Project"},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 0


def test_project_status_filter(
    client, auth_headers, project
):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
        params={"status": "planned"},
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_project_pagination(
    client, auth_headers, project
):
    response = client.get(
        "/api/projects",
        headers=auth_headers("admin"),
        params={"page": 1, "page_size": 1},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["page"] == 1
    assert data["page_size"] == 1
    assert data["total_pages"] == 1
    assert len(data["items"]) == 1


def test_assign_project_manager(
    client, auth_headers, test_users, project
):
    response = client.patch(
        f"/api/projects/{project['id']}/manager",
        headers=auth_headers("admin"),
        json={"manager_id": test_users["manager"].id},
    )

    assert response.status_code == 200
    assert response.json()["manager_id"] == (
        test_users["manager"].id
    )


def test_invalid_manager_assignment(
    client, auth_headers, test_users, project
):
    response = client.patch(
        f"/api/projects/{project['id']}/manager",
        headers=auth_headers("admin"),
        json={"manager_id": test_users["developer"].id},
    )

    assert response.status_code == 400


def test_add_project_member(
    client, auth_headers, test_users, project
):
    response = client.post(
        f"/api/projects/{project['id']}/members",
        headers=auth_headers("admin"),
        json={"user_id": test_users["developer"].id},
    )

    assert response.status_code == 201


def test_duplicate_project_member(
    client, auth_headers, test_users, project
):
    headers = auth_headers("admin")
    url = f"/api/projects/{project['id']}/members"
    payload = {"user_id": test_users["developer"].id}

    first = client.post(
        url, headers=headers, json=payload
    )

    assert first.status_code == 201

    second = client.post(
        url, headers=headers, json=payload
    )

    assert second.status_code == 409


def test_remove_project_member(
    client, auth_headers, test_users, project
):
    headers = auth_headers("admin")
    user_id = test_users["developer"].id
    url = f"/api/projects/{project['id']}/members"

    added = client.post(
        url,
        headers=headers,
        json={"user_id": user_id},
    )

    assert added.status_code == 201

    response = client.delete(
        f"{url}/{user_id}",
        headers=headers,
    )

    assert response.status_code == 204


def test_manager_can_access_assigned_project(
    client, auth_headers, project
):
    response = client.get(
        f"/api/projects/{project['id']}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 200


def test_manager_cannot_access_unassigned_project(
    client, auth_headers
):
    created = client.post(
        "/api/projects",
        headers=auth_headers("admin"),
        json={"name": "Unassigned Test Project"},
    )

    assert created.status_code == 201

    project_id = created.json()["id"]

    response = client.get(
        f"/api/projects/{project_id}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 404


def test_developer_cannot_access_unassigned_project(
    client, auth_headers, project
):
    response = client.get(
        f"/api/projects/{project['id']}",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 404


def test_developer_can_access_assigned_project(
    client, auth_headers, test_users, project
):
    added = client.post(
        f"/api/projects/{project['id']}/members",
        headers=auth_headers("admin"),
        json={"user_id": test_users["developer"].id},
    )

    assert added.status_code == 201

    response = client.get(
        f"/api/projects/{project['id']}",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 200


@pytest.mark.parametrize("name", ["", "AB", "   "])
def test_invalid_project_name(
    client, auth_headers, name
):
    response = client.post(
        "/api/projects",
        headers=auth_headers("admin"),
        json={"name": name},
    )

    assert response.status_code == 422


def test_invalid_project_dates(client, auth_headers):
    response = client.post(
        "/api/projects",
        headers=auth_headers("admin"),
        json={
            "name": "Invalid Date Project",
            "start_date": "2026-12-31",
            "deadline": "2026-12-01",
        },
    )

    assert response.status_code == 422
