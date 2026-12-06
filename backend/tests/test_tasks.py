import pytest


pytestmark = pytest.mark.tasks


@pytest.fixture
def project(client, auth_headers, test_users):
    headers = auth_headers("admin")

    response = client.post(
        "/api/projects",
        headers=headers,
        json={
            "name": "Task Testing Project",
            "manager_id": test_users["manager"].id,
            "status": "in_progress",
        },
    )

    assert response.status_code == 201, response.text

    project = response.json()

    for role in ["developer", "developer_two"]:
        response = client.post(
            f"/api/projects/{project['id']}/members",
            headers=headers,
            json={"user_id": test_users[role].id},
        )

        assert response.status_code == 201, response.text

    return project


@pytest.fixture
def task(client, auth_headers, test_users, project):
    response = client.post(
        "/api/tasks",
        headers=auth_headers("manager"),
        json={
            "title": "Implement Authentication",
            "description": "Automated task testing",
            "project_id": project["id"],
            "assigned_to": test_users["developer"].id,
            "priority": "high",
            "start_date": "2026-12-01",
            "deadline": "2026-12-31",
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_create_task(task, test_users):
    assert task["id"] is not None
    assert task["title"] == "Implement Authentication"
    assert task["status"] == "pending"
    assert task["priority"] == "high"
    assert task["progress"] == 0
    assert task["assigned_to"] == test_users["developer"].id


def test_get_task(client, auth_headers, task):
    response = client.get(
        f"/api/tasks/{task['id']}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 200
    assert response.json()["id"] == task["id"]


def test_list_tasks(client, auth_headers, task):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_update_task(client, auth_headers, task):
    response = client.patch(
        f"/api/tasks/{task['id']}",
        headers=auth_headers("manager"),
        json={
            "title": "Updated Authentication Task",
            "priority": "critical",
        },
    )

    assert response.status_code == 200
    assert response.json()["priority"] == "critical"
    assert response.json()["title"] == (
        "Updated Authentication Task"
    )


def test_delete_task(client, auth_headers, task):
    headers = auth_headers("manager")
    url = f"/api/tasks/{task['id']}"

    response = client.delete(url, headers=headers)

    assert response.status_code == 204

    response = client.get(url, headers=headers)

    assert response.status_code == 404


def test_task_not_found(client, auth_headers):
    response = client.get(
        "/api/tasks/999999",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 404


def test_task_reassignment(
    client, auth_headers, test_users, task
):
    response = client.patch(
        f"/api/tasks/{task['id']}/assign",
        headers=auth_headers("manager"),
        json={
            "assigned_to": test_users["developer_two"].id
        },
    )

    assert response.status_code == 200
    assert response.json()["assigned_to"] == (
        test_users["developer_two"].id
    )


def test_invalid_task_assignee(
    client, auth_headers, test_users, task
):
    response = client.patch(
        f"/api/tasks/{task['id']}/assign",
        headers=auth_headers("manager"),
        json={"assigned_to": test_users["manager"].id},
    )

    assert response.status_code == 400


def test_developer_can_access_own_task(
    client, auth_headers, task
):
    response = client.get(
        f"/api/tasks/{task['id']}",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 200


def test_developer_cannot_access_other_task(
    client, auth_headers, task
):
    response = client.get(
        f"/api/tasks/{task['id']}",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 404


def test_developer_task_list_is_private(
    client, auth_headers, task
):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 0


def test_developer_cannot_edit_task_metadata(
    client, auth_headers, task
):
    response = client.patch(
        f"/api/tasks/{task['id']}",
        headers=auth_headers("developer"),
        json={"priority": "critical"},
    )

    assert response.status_code == 403


def test_developer_cannot_update_other_task(
    client, auth_headers, task
):
    response = client.patch(
        f"/api/tasks/{task['id']}/progress",
        headers=auth_headers("developer_two"),
        json={"progress": 50},
    )

    assert response.status_code == 404


@pytest.mark.parametrize(
    "params",
    [
        {"search": "Authentication"},
        {"priority": "high"},
        {"status": "pending"},
        {"page": 1, "page_size": 1},
        {"sort_by": "deadline_asc"},
    ],
)
def test_task_filters(
    client, auth_headers, task, params
):
    response = client.get(
        "/api/tasks",
        headers=auth_headers("admin"),
        params=params,
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


@pytest.mark.parametrize("title", ["", "AB", "   "])
def test_invalid_task_title(
    client, auth_headers, project, title
):
    response = client.post(
        "/api/tasks",
        headers=auth_headers("manager"),
        json={
            "title": title,
            "project_id": project["id"],
        },
    )

    assert response.status_code == 422


@pytest.mark.parametrize("progress", [-1, 101, 150])
def test_invalid_task_progress(
    client, auth_headers, task, progress
):
    response = client.patch(
        f"/api/tasks/{task['id']}/progress",
        headers=auth_headers("developer"),
        json={"progress": progress},
    )

    assert response.status_code == 422


def test_invalid_task_dates(
    client, auth_headers, project
):
    response = client.post(
        "/api/tasks",
        headers=auth_headers("manager"),
        json={
            "title": "Invalid Date Task",
            "project_id": project["id"],
            "start_date": "2026-12-31",
            "deadline": "2026-12-01",
        },
    )

    assert response.status_code == 422


def test_complete_task_workflow(
    client, auth_headers, task
):
    developer = auth_headers("developer")
    manager = auth_headers("manager")
    url = f"/api/tasks/{task['id']}"

    # Start the task.
    response = client.patch(
        f"{url}/status",
        headers=developer,
        json={"status": "in_progress"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"

    # Update progress.
    response = client.patch(
        f"{url}/progress",
        headers=developer,
        json={"progress": 50},
    )

    assert response.status_code == 200
    assert response.json()["progress"] == 50

    # Reject premature review submission.
    response = client.patch(
        f"{url}/status",
        headers=developer,
        json={"status": "in_review"},
    )

    assert response.status_code in (400, 409)

    # Complete the development work.
    response = client.patch(
        f"{url}/progress",
        headers=developer,
        json={"progress": 100},
    )

    assert response.status_code == 200

    # Submit for review.
    response = client.patch(
        f"{url}/status",
        headers=developer,
        json={"status": "in_review"},
    )

    assert response.status_code == 200
    assert response.json()["status"] == "in_review"

    # Manager requests corrections.
    response = client.post(
        f"{url}/review",
        headers=manager,
        json={
            "approved": False,
            "feedback": "Improve input validation.",
        },
    )

    assert response.status_code == 200
    assert response.json()["status"] == "in_progress"
    assert response.json()["progress"] == 90

    # Developer completes corrections.
    response = client.patch(
        f"{url}/progress",
        headers=developer,
        json={"progress": 100},
    )

    assert response.status_code == 200

    # Resubmit for review.
    response = client.patch(
        f"{url}/status",
        headers=developer,
        json={"status": "in_review"},
    )

    assert response.status_code == 200

    # Manager approves the task.
    response = client.post(
        f"{url}/review",
        headers=manager,
        json={
            "approved": True,
            "feedback": "All requirements completed.",
        },
    )

    assert response.status_code == 200

    data = response.json()

    assert data["status"] == "completed"
    assert data["progress"] == 100
    assert data["completed_at"] is not None

    # Verify completed status is persisted.
    response = client.get(url, headers=developer)

    assert response.status_code == 200
    assert response.json()["status"] == "completed"
