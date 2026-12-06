
from math import ceil

from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.activity_log import ActivityLog
from app.models.user import User, UserRole
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task

from app.services.task_service import get_task
from app.services.project_service import get_project


# 1. Role-based activity access

def activity_access_filters(current_user: User):

    if current_user.role == UserRole.ADMIN:
        return []

    if current_user.role == UserRole.PROJECT_MANAGER:
        return [
            ActivityLog.project_id.in_(
                select(Project.id).where(
                    Project.manager_id == current_user.id
                )
            )
        ]

    if current_user.role == UserRole.DEVELOPER:
        return [
            ActivityLog.task_id.in_(
                select(Task.id).where(
                    Task.assigned_to == current_user.id,
                    Task.project_id.in_(
                        select(ProjectMember.project_id).where(
                            ProjectMember.user_id == current_user.id
                        )
                    ),
                )
            )
        ]

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


# 2. List accessible activity records

def list_activities(
    db: Session,
    current_user: User,
    page: int = 1,
    page_size: int = 10,
    project_id: int | None = None,
    task_id: int | None = None,
    action: str | None = None,
):

    filters = activity_access_filters(current_user)

    if project_id is not None:
        filters.append(
            ActivityLog.project_id == project_id
        )

    if task_id is not None:
        filters.append(
            ActivityLog.task_id == task_id
        )

    if action:
        filters.append(
            ActivityLog.action == action
        )

    total = db.scalar(
        select(func.count(ActivityLog.id))
        .where(*filters)
    ) or 0

    activities = db.scalars(
        select(ActivityLog)
        .where(*filters)
        .order_by(
            ActivityLog.created_at.desc(),
            ActivityLog.id.desc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return {
        "items": activities,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size),
    }


# 3. List individual task activity

def list_task_activities(
    db: Session,
    task_id: int,
    current_user: User,
    page: int = 1,
    page_size: int = 10,
):

    get_task(
        db,
        task_id,
        current_user,
    )

    return list_activities(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        task_id=task_id,
    )


# 4. List project activity

def list_project_activities(
    db: Session,
    project_id: int,
    current_user: User,
    page: int = 1,
    page_size: int = 10,
):

    if current_user.role == UserRole.DEVELOPER:
        raise HTTPException(
            status_code=403,
            detail="Project activity requires manager or admin permission",
        )

    get_project(
        db,
        project_id,
        current_user,
    )

    return list_activities(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        project_id=project_id,
    )
