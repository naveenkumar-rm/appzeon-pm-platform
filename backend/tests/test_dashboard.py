from datetime import date, timedelta

import pytest


pytestmark = pytest.mark.dashboard


@pytest.fixture
def dashboard_data(client, auth_headers, test_users):
    admin = auth_headers("admin")
    manager = auth_headers("manager")
    developer = auth_headers("developer")

    response = client.post(
        "/api/projects",
        headers=admin,
        json={
            "name": "Dashboard Testing Project",
            "manager_id": test_users["manager"].id,
            "status": "in_progress",
        },
    )

    assert response.status_code == 201, response.text

    project_id = response.json()["id"]

    for role in ["developer", "developer_two"]:
        response = client.post(
            f"/api/projects/{project_id}/members",
            headers=admin,
            json={"user_id": test_users[role].id},
        )

        assert response.status_code == 201

    today = date.today()
    yesterday = (today - timedelta(days=1)).isoformat()
    tomorrow = (today + timedelta(days=1)).isoformat()

    task_data = [
        ("Pending Task", "developer", "low", yesterday),
        ("Active Task", "developer", "medium", tomorrow),
        ("Completed Task", "developer", "high", tomorrow),
        ("Other Developer Task", "developer_two", "critical", tomorrow),
    ]

    tasks = []

    for title, role, priority, deadline in task_data:
        response = client.post(
            "/api/tasks",
            headers=manager,
            json={
                "title": title,
                "project_id": project_id,
                "assigned_to": test_users[role].id,
                "priority": priority,
                "deadline": deadline,
            },
        )

        assert response.status_code == 201, response.text
        tasks.append(response.json())

    active_url = f"/api/tasks/{tasks[1]['id']}"
    completed_url = f"/api/tasks/{tasks[2]['id']}"

    response = client.patch(
        f"{active_url}/status",
        headers=developer,
        json={"status": "in_progress"},
    )

    assert response.status_code == 200

    response = client.patch(
        f"{completed_url}/status",
        headers=developer,
        json={"status": "in_progress"},
    )

    assert response.status_code == 200

    response = client.patch(
        f"{completed_url}/progress",
        headers=developer,
        json={"progress": 100},
    )

    assert response.status_code == 200

    response = client.patch(
        f"{completed_url}/status",
        headers=developer,
        json={"status": "in_review"},
    )

    assert response.status_code == 200

    response = client.post(
        f"{completed_url}/review",
        headers=manager,
        json={"approved": True},
    )

    assert response.status_code == 200

    return {
        "project_id": project_id,
        "tasks": tasks,
    }


def get_dashboard(client, auth_headers, role):
    response = client.get(
        "/api/dashboard",
        headers=auth_headers(role),
    )

    assert response.status_code == 200, response.text

    return response.json()


def test_admin_user_statistics(client, auth_headers):
    data = get_dashboard(client, auth_headers, "admin")
    stats = data["user_statistics"]

    assert stats["total_users"] == 4
    assert stats["total_admins"] == 1
    assert stats["total_managers"] == 1
    assert stats["total_developers"] == 2
    assert stats["active_users"] == 4
    assert stats["inactive_users"] == 0


@pytest.mark.parametrize("role", ["manager", "developer"])
def test_non_admin_user_statistics_hidden(
    client, auth_headers, role
):
    data = get_dashboard(client, auth_headers, role)

    assert data.get("user_statistics") is None


def test_admin_project_statistics(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "admin")
    stats = data["project_statistics"]

    assert stats["total_projects"] == 1
    assert stats["in_progress_projects"] == 1


def test_admin_task_statistics(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "admin")
    stats = data["task_statistics"]

    assert stats["total_tasks"] == 4
    assert stats["assigned_tasks"] == 4
    assert stats["unassigned_tasks"] == 0
    assert stats["pending_tasks"] == 2
    assert stats["in_progress_tasks"] == 1
    assert stats["in_review_tasks"] == 0
    assert stats["completed_tasks"] == 1
    assert stats["overdue_tasks"] == 1


def test_manager_task_statistics(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "manager")

    assert data["project_statistics"]["total_projects"] == 1
    assert data["task_statistics"]["total_tasks"] == 4


def test_developer_task_statistics(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "developer")
    stats = data["task_statistics"]

    assert stats["total_tasks"] == 3
    assert stats["pending_tasks"] == 1
    assert stats["in_progress_tasks"] == 1
    assert stats["completed_tasks"] == 1
    assert stats["overdue_tasks"] == 1


def test_other_developer_statistics(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(
        client, auth_headers, "developer_two"
    )

    stats = data["task_statistics"]

    assert stats["total_tasks"] == 1
    assert stats["pending_tasks"] == 1
    assert stats["completed_tasks"] == 0
    assert stats["overdue_tasks"] == 0


@pytest.mark.parametrize(
    "role,expected",
    [
        ("admin", 25.0),
        ("manager", 25.0),
        ("developer", 33.33),
        ("developer_two", 0.0),
    ],
)
def test_completion_percentage(
    client, auth_headers, dashboard_data, role, expected
):
    data = get_dashboard(client, auth_headers, role)

    assert data["task_statistics"][
        "completion_percentage"
    ] == pytest.approx(expected, abs=0.01)


def test_task_status_chart(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "admin")
    chart = data["task_status_distribution"]

    assert chart["pending"] == 2
    assert chart["in_progress"] == 1
    assert chart["in_review"] == 0
    assert chart["completed"] == 1


def test_task_priority_chart(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "admin")
    chart = data["task_priority_distribution"]

    assert chart["low"] == 1
    assert chart["medium"] == 1
    assert chart["high"] == 1
    assert chart["critical"] == 1


def test_developer_priority_chart(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "developer")
    chart = data["task_priority_distribution"]

    assert chart["low"] == 1
    assert chart["medium"] == 1
    assert chart["high"] == 1
    assert chart["critical"] == 0


def test_recent_activity(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "admin")

    assert len(data["recent_activity"]) > 0
    assert len(data["recent_activity"]) <= 10


def test_developer_recent_activity_is_private(
    client, auth_headers, dashboard_data
):
    data = get_dashboard(client, auth_headers, "developer")

    private_task_id = dashboard_data["tasks"][3]["id"]

    assert all(
        activity["task_id"] != private_task_id
        for activity in data["recent_activity"]
    )


@pytest.mark.parametrize(
    "role",
    ["admin", "manager", "developer"],
)
def test_empty_dashboard(client, auth_headers, role):
    data = get_dashboard(client, auth_headers, role)

    assert data["project_statistics"]["total_projects"] == 0
    assert data["task_statistics"]["total_tasks"] == 0
    assert data["task_statistics"]["completion_percentage"] == 0


def test_dashboard_requires_authentication(client):
    response = client.get("/api/dashboard")

    assert response.status_code == 401
