
from datetime import date

from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.project import Project, ProjectStatus
from app.models.task import Task, TaskStatus, TaskPriority

from app.services.project_service import project_access_filters
from app.services.task_service import task_access_filters
from app.services.activity_service import list_activities


# 1. Reusable database count function

def count_records(db, model, *filters):

    return db.scalar(
        select(func.count(model.id))
        .where(*filters)
    ) or 0


# 2. User statistics

def get_user_statistics(
    db: Session,
    current_user: User,
):

    if current_user.role != UserRole.ADMIN:
        return None

    return {
        "total_users": count_records(db, User),

        "total_admins": count_records(
            db, User,
            User.role == UserRole.ADMIN,
        ),

        "total_managers": count_records(
            db, User,
            User.role == UserRole.PROJECT_MANAGER,
        ),

        "total_developers": count_records(
            db, User,
            User.role == UserRole.DEVELOPER,
        ),

        "active_users": count_records(
            db, User,
            User.is_active.is_(True),
        ),

        "inactive_users": count_records(
            db, User,
            User.is_active.is_(False),
        ),
    }


# 3. Project statistics

def get_project_statistics(
    db: Session,
    current_user: User,
):

    filters = project_access_filters(current_user)

    return {
        "total_projects": count_records(
            db, Project, *filters,
        ),

        "planned_projects": count_records(
            db, Project, *filters,
            Project.status == ProjectStatus.PLANNED,
        ),

        "in_progress_projects": count_records(
            db, Project, *filters,
            Project.status == ProjectStatus.IN_PROGRESS,
        ),

        "completed_projects": count_records(
            db, Project, *filters,
            Project.status == ProjectStatus.COMPLETED,
        ),

        "on_hold_projects": count_records(
            db, Project, *filters,
            Project.status == ProjectStatus.ON_HOLD,
        ),

        "overdue_projects": count_records(
            db, Project, *filters,
            Project.deadline.is_not(None),
            Project.deadline < date.today(),
            Project.status != ProjectStatus.COMPLETED,
        ),
    }


# 4. Task statistics

def get_task_statistics(
    db: Session,
    current_user: User,
):

    filters = task_access_filters(current_user)

    total_tasks = count_records(
        db, Task, *filters,
    )

    completed_tasks = count_records(
        db, Task, *filters,
        Task.status == TaskStatus.COMPLETED,
    )

    completion_percentage = (
        round(
            completed_tasks / total_tasks * 100,
            2,
        )
        if total_tasks > 0
        else 0.0
    )

    return {
        "total_tasks": total_tasks,

        "assigned_tasks": count_records(
            db, Task, *filters,
            Task.assigned_to.is_not(None),
        ),

        "unassigned_tasks": count_records(
            db, Task, *filters,
            Task.assigned_to.is_(None),
        ),

        "pending_tasks": count_records(
            db, Task, *filters,
            Task.status == TaskStatus.PENDING,
        ),

        "in_progress_tasks": count_records(
            db, Task, *filters,
            Task.status == TaskStatus.IN_PROGRESS,
        ),

        "in_review_tasks": count_records(
            db, Task, *filters,
            Task.status == TaskStatus.IN_REVIEW,
        ),

        "completed_tasks": completed_tasks,

        "overdue_tasks": count_records(
            db, Task, *filters,
            Task.deadline.is_not(None),
            Task.deadline < date.today(),
            Task.status != TaskStatus.COMPLETED,
        ),

        "completion_percentage": completion_percentage,
    }


# 5. Task status chart data

def get_task_status_distribution(task_statistics):

    return {
        "pending": task_statistics["pending_tasks"],
        "in_progress": task_statistics["in_progress_tasks"],
        "in_review": task_statistics["in_review_tasks"],
        "completed": task_statistics["completed_tasks"],
    }


# 6. Task priority chart data

def get_task_priority_distribution(
    db: Session,
    current_user: User,
):

    filters = task_access_filters(current_user)

    return {
        "low": count_records(
            db, Task, *filters,
            Task.priority == TaskPriority.LOW,
        ),

        "medium": count_records(
            db, Task, *filters,
            Task.priority == TaskPriority.MEDIUM,
        ),

        "high": count_records(
            db, Task, *filters,
            Task.priority == TaskPriority.HIGH,
        ),

        "critical": count_records(
            db, Task, *filters,
            Task.priority == TaskPriority.CRITICAL,
        ),
    }


# 7. Recent activity

def get_recent_activity(
    db: Session,
    current_user: User,
):

    result = list_activities(
        db=db,
        current_user=current_user,
        page=1,
        page_size=10,
    )

    return result["items"]


# 8. Complete role-based dashboard

def get_dashboard(
    db: Session,
    current_user: User,
):

    task_statistics = get_task_statistics(
        db,
        current_user,
    )

    return {
        "role": current_user.role,

        "user_statistics": get_user_statistics(
            db,
            current_user,
        ),

        "project_statistics": get_project_statistics(
            db,
            current_user,
        ),

        "task_statistics": task_statistics,

        "task_status_distribution":
            get_task_status_distribution(
                task_statistics
            ),

        "task_priority_distribution":
            get_task_priority_distribution(
                db,
                current_user,
            ),

        "recent_activity": get_recent_activity(
            db,
            current_user,
        ),
    }
