import pytest


pytestmark = pytest.mark.comments


@pytest.fixture
def project(client, auth_headers, test_users):
    headers = auth_headers("admin")

    response = client.post(
        "/api/projects",
        headers=headers,
        json={
            "name": "Comments Testing Project",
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

        assert response.status_code == 201

    return project


@pytest.fixture
def task(client, auth_headers, test_users, project):
    response = client.post(
        "/api/tasks",
        headers=auth_headers("manager"),
        json={
            "title": "Comments Testing Task",
            "project_id": project["id"],
            "assigned_to": test_users["developer"].id,
            "priority": "high",
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


@pytest.fixture
def comment(client, auth_headers, task):
    response = client.post(
        "/api/comments",
        headers=auth_headers("developer"),
        json={
            "task_id": task["id"],
            "content": "Development work has started.",
        },
    )

    assert response.status_code == 201, response.text

    return response.json()


def test_create_comment(comment, test_users, task):
    assert comment["id"] is not None
    assert comment["task_id"] == task["id"]
    assert comment["user_id"] == test_users["developer"].id
    assert comment["content"] == "Development work has started."
    assert comment["created_at"] is not None


def test_get_comment(client, auth_headers, comment):
    response = client.get(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 200
    assert response.json()["id"] == comment["id"]


@pytest.mark.parametrize(
    "role",
    ["admin", "manager", "developer"],
)
def test_list_task_comments(
    client, auth_headers, task, comment, role
):
    response = client.get(
        f"/api/comments/task/{task['id']}",
        headers=auth_headers(role),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_update_own_comment(
    client, auth_headers, comment
):
    response = client.patch(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("developer"),
        json={"content": "Development work is progressing."},
    )

    assert response.status_code == 200
    assert response.json()["content"] == (
        "Development work is progressing."
    )


def test_delete_own_comment(
    client, auth_headers, comment
):
    headers = auth_headers("developer")
    url = f"/api/comments/{comment['id']}"

    response = client.delete(url, headers=headers)

    assert response.status_code == 204

    response = client.get(url, headers=headers)

    assert response.status_code == 404


def test_admin_can_delete_comment(
    client, auth_headers, comment
):
    response = client.delete(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 204


def test_manager_cannot_edit_developer_comment(
    client, auth_headers, comment
):
    response = client.patch(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("manager"),
        json={"content": "Unauthorized modification"},
    )

    assert response.status_code == 403


def test_manager_cannot_delete_developer_comment(
    client, auth_headers, comment
):
    response = client.delete(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 403


def test_other_developer_cannot_read_comment(
    client, auth_headers, comment
):
    response = client.get(
        f"/api/comments/{comment['id']}",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 404


def test_other_developer_cannot_list_comments(
    client, auth_headers, task
):
    response = client.get(
        f"/api/comments/task/{task['id']}",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 404


def test_other_developer_cannot_create_comment(
    client, auth_headers, task
):
    response = client.post(
        "/api/comments",
        headers=auth_headers("developer_two"),
        json={
            "task_id": task["id"],
            "content": "Unauthorized comment",
        },
    )

    assert response.status_code == 404


@pytest.mark.parametrize("content", ["", "   "])
def test_invalid_comment_content(
    client, auth_headers, task, content
):
    response = client.post(
        "/api/comments",
        headers=auth_headers("developer"),
        json={
            "task_id": task["id"],
            "content": content,
        },
    )

    assert response.status_code == 422


def test_comment_pagination(
    client, auth_headers, task, comment
):
    response = client.get(
        f"/api/comments/task/{task['id']}",
        headers=auth_headers("developer"),
        params={"page": 1, "page_size": 1},
    )

    assert response.status_code == 200

    data = response.json()

    assert data["total"] == 1
    assert data["page"] == 1
    assert data["page_size"] == 1
    assert len(data["items"]) == 1


def test_task_creation_activity(
    client, auth_headers, task
):
    response = client.get(
        f"/api/activity/task/{task['id']}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 200

    activities = response.json()["items"]

    assert any(
        item["action"] == "task_created"
        for item in activities
    )


def test_task_status_activity(
    client, auth_headers, task
):
    headers = auth_headers("developer")

    response = client.patch(
        f"/api/tasks/{task['id']}/status",
        headers=headers,
        json={"status": "in_progress"},
    )

    assert response.status_code == 200

    response = client.get(
        f"/api/activity/task/{task['id']}",
        headers=headers,
    )

    assert response.status_code == 200

    activities = response.json()["items"]

    assert len(activities) >= 2

    assert any(
        item["action"] != "task_created"
        for item in activities
    )


def test_task_assignment_activity(
    client, auth_headers, test_users, task
):
    headers = auth_headers("manager")

    response = client.patch(
        f"/api/tasks/{task['id']}/assign",
        headers=headers,
        json={
            "assigned_to": test_users["developer_two"].id
        },
    )

    assert response.status_code == 200

    response = client.get(
        f"/api/activity/task/{task['id']}",
        headers=headers,
    )

    assert response.status_code == 200

    activities = response.json()["items"]

    assert len(activities) >= 2

    assert any(
        item["action"] != "task_created"
        for item in activities
    )


def test_activity_contains_timestamp_and_user(
    client, auth_headers, task
):
    response = client.get(
        f"/api/activity/task/{task['id']}",
        headers=auth_headers("admin"),
    )

    assert response.status_code == 200

    activities = response.json()["items"]

    assert len(activities) >= 1

    for activity in activities:
        assert activity["created_at"] is not None
        assert activity["user_id"] is not None
        assert activity["task_id"] == task["id"]


def test_other_developer_cannot_access_task_activity(
    client, auth_headers, task
):
    response = client.get(
        f"/api/activity/task/{task['id']}",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 404


def test_other_developer_activity_list_is_private(
    client, auth_headers, task
):
    response = client.get(
        "/api/activity",
        headers=auth_headers("developer_two"),
    )

    assert response.status_code == 200
    assert response.json()["total"] == 0


def test_manager_can_access_project_activity(
    client, auth_headers, project, task
):
    response = client.get(
        f"/api/activity/project/{project['id']}",
        headers=auth_headers("manager"),
    )

    assert response.status_code == 200
    assert response.json()["total"] >= 1


def test_developer_cannot_access_project_activity(
    client, auth_headers, project, task
):
    response = client.get(
        f"/api/activity/project/{project['id']}",
        headers=auth_headers("developer"),
    )

    assert response.status_code == 403


def test_activity_filter(
    client, auth_headers, task
):
    response = client.get(
        "/api/activity",
        headers=auth_headers("admin"),
        params={
            "task_id": task["id"],
            "action": "task_created",
        },
    )

    assert response.status_code == 200
    assert response.json()["total"] == 1


def test_unauthenticated_comment_access(client):
    response = client.get("/api/comments/task/1")

    assert response.status_code == 401
