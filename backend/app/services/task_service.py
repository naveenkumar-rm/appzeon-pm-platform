
from datetime import date, datetime, timezone
from math import ceil

from fastapi import HTTPException
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session

from app.models.user import User, UserRole
from app.models.project import Project
from app.models.project_member import ProjectMember
from app.models.task import Task, TaskStatus, TaskPriority
from app.models.comment import Comment
from app.models.activity_log import ActivityLog

from app.schemas.task import TaskCreate, TaskUpdate


# 1. Manager permission validation

def ensure_task_manager(current_user: User):

    if current_user.role not in (
        UserRole.ADMIN,
        UserRole.PROJECT_MANAGER,
    ):
        raise HTTPException(
            status_code=403,
            detail="Admin or project manager permission required",
        )


# 2. Project access validation

def get_managed_project(
    db: Session,
    project_id: int,
    current_user: User,
):

    ensure_task_manager(current_user)

    project = db.get(Project, project_id)

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    if (
        current_user.role == UserRole.PROJECT_MANAGER
        and project.manager_id != current_user.id
    ):
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    return project


# 3. Developer assignment validation

def validate_assignee(
    db: Session,
    project_id: int,
    user_id: int,
):

    developer = db.get(User, user_id)

    if developer is None:
        raise HTTPException(
            status_code=404,
            detail="Developer not found",
        )

    if (
        developer.role != UserRole.DEVELOPER
        or not developer.is_active
    ):
        raise HTTPException(
            status_code=400,
            detail="An active developer is required",
        )

    member = db.scalar(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )

    if member is None:
        raise HTTPException(
            status_code=400,
            detail="Developer is not assigned to this project",
        )

    return developer


# 4. Role-based task filtering

def task_access_filters(current_user: User):

    if current_user.role == UserRole.ADMIN:
        return []

    if current_user.role == UserRole.PROJECT_MANAGER:
        return [
            Task.project_id.in_(
                select(Project.id).where(
                    Project.manager_id == current_user.id
                )
            )
        ]

    if current_user.role == UserRole.DEVELOPER:
        return [
            Task.assigned_to == current_user.id,
            Task.project_id.in_(
                select(ProjectMember.project_id).where(
                    ProjectMember.user_id == current_user.id
                )
            ),
        ]

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


# 5. Get individual task

def get_task(
    db: Session,
    task_id: int,
    current_user: User,
):

    task = db.scalar(
        select(Task).where(
            Task.id == task_id,
            *task_access_filters(current_user),
        )
    )

    if task is None:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    return task


# 6. Create task

def create_task(
    db: Session,
    data: TaskCreate,
    current_user: User,
):

    get_managed_project(
        db, data.project_id, current_user
    )

    if data.assigned_to is not None:
        validate_assignee(
            db,
            data.project_id,
            data.assigned_to,
        )

    task = Task(
        **data.model_dump(),
        created_by=current_user.id,
        status=TaskStatus.PENDING,
        progress=0,
    )

    db.add(task)
    db.flush()

    record_task_activity(
        db,
        task,
        current_user,
        "task_created",
        "Task created",
        {},
        {
            "status": task.status.value,
            "assigned_to": task.assigned_to,
        },
    )

    db.commit()
    db.refresh(task)

    return task


# 7. List tasks with filters and pagination

def list_tasks(
    db: Session,
    current_user: User,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    project_id: int | None = None,
    assigned_to: int | None = None,
    overdue: bool | None = None,
    sort_by: str = "newest",
):

    filters = task_access_filters(current_user)

    if search:
        pattern = f"%{search.strip()}%"

        filters.append(
            or_(
                Task.title.ilike(pattern),
                Task.description.ilike(pattern),
            )
        )

    if status is not None:
        filters.append(Task.status == status)

    if priority is not None:
        filters.append(Task.priority == priority)

    if project_id is not None:
        filters.append(Task.project_id == project_id)

    if assigned_to is not None:
        filters.append(Task.assigned_to == assigned_to)

    if overdue is True:
        filters.extend([
            Task.deadline.is_not(None),
            Task.deadline < date.today(),
            Task.status != TaskStatus.COMPLETED,
        ])

    elif overdue is False:
        filters.append(
            or_(
                Task.deadline.is_(None),
                Task.deadline >= date.today(),
                Task.status == TaskStatus.COMPLETED,
            )
        )

    total = db.scalar(
        select(func.count(Task.id)).where(*filters)
    ) or 0

    query = select(Task).where(*filters)

    if sort_by == "deadline_asc":
        query = query.order_by(
            Task.deadline.asc().nulls_last(),
            Task.id.desc(),
        )

    elif sort_by == "deadline_desc":
        query = query.order_by(
            Task.deadline.desc().nulls_last(),
            Task.id.desc(),
        )

    else:
        query = query.order_by(Task.id.desc())

    tasks = db.scalars(
        query
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return {
        "items": tasks,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size),
    }


# 8. Update task details

def update_task(
    db: Session,
    task_id: int,
    data: TaskUpdate,
    current_user: User,
):

    ensure_task_manager(current_user)

    task = get_task(
        db, task_id, current_user
    )

    changes = data.model_dump(exclude_unset=True)

    for field in ("title", "priority"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    start_date = changes.get(
        "start_date", task.start_date
    )

    deadline = changes.get(
        "deadline", task.deadline
    )

    if start_date and deadline and deadline < start_date:
        raise HTTPException(
            status_code=422,
            detail="Deadline cannot be before start date",
        )

    for field, value in changes.items():
        setattr(task, field, value)

    db.commit()
    db.refresh(task)

    return task


# 9. Assign task to developer

def assign_task(
    db: Session,
    task_id: int,
    user_id: int,
    current_user: User,
):

    ensure_task_manager(current_user)

    task = get_task(
        db, task_id, current_user
    )

    validate_assignee(
        db, task.project_id, user_id
    )

    if task.status in (
        TaskStatus.IN_REVIEW,
        TaskStatus.COMPLETED,
    ):
        raise HTTPException(
            status_code=409,
            detail="Cannot reassign a task under review or completed",
        )

    old_assignee = task.assigned_to

    task.assigned_to = user_id

    if old_assignee != user_id:

        record_task_activity(
            db,
            task,
            current_user,
            "task_assigned",
            "Task assignment changed",
            {"assigned_to": old_assignee},
            {"assigned_to": user_id},
        )

    db.commit()
    db.refresh(task)

    return task


# 10. Delete task

def delete_task(
    db: Session,
    task_id: int,
    current_user: User,
):

    ensure_task_manager(current_user)

    task = get_task(
        db, task_id, current_user
    )

    db.delete(task)
    db.commit()


# 11. Record task activity

def record_task_activity(
    db: Session,
    task: Task,
    current_user: User,
    action: str,
    description: str,
    old_value: dict,
    new_value: dict,
):

    activity = ActivityLog(
        user_id=current_user.id,
        project_id=task.project_id,
        task_id=task.id,
        action=action,
        description=description,
        old_value=old_value,
        new_value=new_value,
    )

    db.add(activity)


# 12. Update task status

def update_task_status(
    db: Session,
    task_id: int,
    new_status: TaskStatus,
    current_user: User,
):

    task = get_task(
        db, task_id, current_user
    )

    if current_user.role != UserRole.DEVELOPER:
        raise HTTPException(
            status_code=403,
            detail="Only assigned developers can submit status updates",
        )

    allowed_transitions = {
        TaskStatus.PENDING: [
            TaskStatus.IN_PROGRESS
        ],
        TaskStatus.IN_PROGRESS: [
            TaskStatus.IN_REVIEW
        ],
        TaskStatus.IN_REVIEW: [],
        TaskStatus.COMPLETED: [],
    }

    old_status = task.status

    if new_status not in allowed_transitions[old_status]:
        raise HTTPException(
            status_code=409,
            detail="Invalid task status transition",
        )

    if (
        new_status == TaskStatus.IN_REVIEW
        and task.progress != 100
    ):
        raise HTTPException(
            status_code=409,
            detail="Task progress must be 100 before submission",
        )

    task.status = new_status

    record_task_activity(
        db,
        task,
        current_user,
        "task_status_changed",
        "Task status updated",
        {"status": old_status.value},
        {"status": new_status.value},
    )

    db.commit()
    db.refresh(task)

    return task


# 13. Update task progress

def update_task_progress(
    db: Session,
    task_id: int,
    progress: int,
    current_user: User,
):

    task = get_task(
        db, task_id, current_user
    )

    if current_user.role != UserRole.DEVELOPER:
        raise HTTPException(
            status_code=403,
            detail="Only assigned developers can update progress",
        )

    if task.status != TaskStatus.IN_PROGRESS:
        raise HTTPException(
            status_code=409,
            detail="Task must be in progress",
        )

    if not 0 <= progress <= 100:
        raise HTTPException(
            status_code=422,
            detail="Progress must be between 0 and 100",
        )

    old_progress = task.progress

    task.progress = progress

    if old_progress != progress:

        record_task_activity(
            db,
            task,
            current_user,
            "task_progress_updated",
            "Task progress updated",
            {"progress": old_progress},
            {"progress": progress},
        )

    db.commit()
    db.refresh(task)

    return task


# 14. Review and approve task

def review_task(
    db: Session,
    task_id: int,
    approved: bool,
    feedback: str | None,
    current_user: User,
):

    ensure_task_manager(current_user)

    task = get_task(
        db, task_id, current_user
    )

    if task.status != TaskStatus.IN_REVIEW:
        raise HTTPException(
            status_code=409,
            detail="Task must be in review",
        )

    if not approved and not (
        feedback and feedback.strip()
    ):
        raise HTTPException(
            status_code=422,
            detail="Feedback is required when requesting changes",
        )

    old_status = task.status
    old_progress = task.progress

    if approved:

        task.status = TaskStatus.COMPLETED
        task.progress = 100
        task.completed_at = datetime.now(
            timezone.utc
        )

        action = "task_approved"
        description = "Task approved and completed"

    else:

        task.status = TaskStatus.IN_PROGRESS
        task.progress = 90
        task.completed_at = None

        action = "task_changes_requested"
        description = "Task returned for changes"

    if feedback and feedback.strip():

        comment = Comment(
            task_id=task.id,
            user_id=current_user.id,
            content=feedback.strip(),
        )

        db.add(comment)

    record_task_activity(
        db,
        task,
        current_user,
        action,
        description,
        {
            "status": old_status.value,
            "progress": old_progress,
        },
        {
            "status": task.status.value,
            "progress": task.progress,
        },
    )

    db.commit()
    db.refresh(task)

    return task
