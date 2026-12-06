
from math import ceil

from fastapi import HTTPException
from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.user import User, UserRole
from app.models.project import Project, ProjectStatus
from app.models.project_member import ProjectMember
from app.models.task import Task

from app.schemas.project import ProjectCreate, ProjectUpdate


def ensure_admin(current_user: User):

    if current_user.role != UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Admin permission required",
        )


def validate_manager(db: Session, manager_id: int):

    manager = db.get(User, manager_id)

    if manager is None:
        raise HTTPException(
            status_code=404,
            detail="Project manager not found",
        )

    if (
        manager.role != UserRole.PROJECT_MANAGER
        or not manager.is_active
    ):
        raise HTTPException(
            status_code=400,
            detail="An active project manager is required",
        )

    return manager


def create_project(
    db: Session,
    data: ProjectCreate,
    current_user: User,
):

    ensure_admin(current_user)

    if data.manager_id is not None:
        validate_manager(db, data.manager_id)

    project = Project(
        **data.model_dump(),
        created_by=current_user.id,
    )

    db.add(project)
    db.commit()
    db.refresh(project)

    return project


def project_access_filters(current_user: User):

    if current_user.role == UserRole.ADMIN:
        return []

    if current_user.role == UserRole.PROJECT_MANAGER:
        return [
            Project.manager_id == current_user.id
        ]

    if current_user.role == UserRole.DEVELOPER:
        return [
            Project.id.in_(
                select(ProjectMember.project_id)
                .where(
                    ProjectMember.user_id == current_user.id
                )
            )
        ]

    raise HTTPException(
        status_code=403,
        detail="Access denied",
    )


def get_project(
    db: Session,
    project_id: int,
    current_user: User,
):

    project = db.scalar(
        select(Project).where(
            Project.id == project_id,
            *project_access_filters(current_user),
        )
    )

    if project is None:
        raise HTTPException(
            status_code=404,
            detail="Project not found",
        )

    return project


def list_projects(
    db: Session,
    current_user: User,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    status: ProjectStatus | None = None,
):

    filters = project_access_filters(current_user)

    if search:
        pattern = f"%{search.strip()}%"

        filters.append(
            or_(
                Project.name.ilike(pattern),
                Project.description.ilike(pattern),
            )
        )

    if status is not None:
        filters.append(Project.status == status)

    total = db.scalar(
        select(func.count(Project.id))
        .where(*filters)
    ) or 0

    projects = db.scalars(
        select(Project)
        .where(*filters)
        .order_by(Project.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return {
        "items": projects,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size),
    }


def update_project(
    db: Session,
    project_id: int,
    data: ProjectUpdate,
    current_user: User,
):

    ensure_admin(current_user)

    project = get_project(
        db, project_id, current_user
    )

    changes = data.model_dump(exclude_unset=True)

    for field in ("name", "status"):
        if field in changes and changes[field] is None:
            raise HTTPException(
                status_code=422,
                detail=f"{field} cannot be null",
            )

    start_date = changes.get(
        "start_date", project.start_date
    )

    deadline = changes.get(
        "deadline", project.deadline
    )

    if start_date and deadline and deadline < start_date:
        raise HTTPException(
            status_code=422,
            detail="Deadline cannot be before start date",
        )

    for field, value in changes.items():
        setattr(project, field, value)

    db.commit()
    db.refresh(project)

    return project


def delete_project(
    db: Session,
    project_id: int,
    current_user: User,
):

    ensure_admin(current_user)

    project = get_project(
        db, project_id, current_user
    )

    db.delete(project)
    db.commit()


def assign_manager(
    db: Session,
    project_id: int,
    manager_id: int,
    current_user: User,
):

    ensure_admin(current_user)

    project = get_project(
        db, project_id, current_user
    )

    validate_manager(db, manager_id)

    project.manager_id = manager_id

    db.commit()
    db.refresh(project)

    return project


def add_project_member(
    db: Session,
    project_id: int,
    user_id: int,
    current_user: User,
):

    ensure_admin(current_user)

    get_project(db, project_id, current_user)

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

    existing_member = db.scalar(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )

    if existing_member:
        raise HTTPException(
            status_code=409,
            detail="Developer already assigned to project",
        )

    member = ProjectMember(
        project_id=project_id,
        user_id=user_id,
        assigned_by=current_user.id,
    )

    try:
        db.add(member)
        db.commit()
        db.refresh(member)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to assign developer",
        )

    return member


def list_project_members(db, project_id, current_user):
    get_project(db, project_id, current_user)

    if current_user.role == UserRole.DEVELOPER:
        raise HTTPException(
            status_code=403,
            detail="You do not have permission to view project members",
        )

    statement = (
        select(ProjectMember, User)
        .join(User, ProjectMember.user_id == User.id)
        .where(ProjectMember.project_id == project_id)
        .order_by(ProjectMember.id)
    )

    rows = db.execute(statement).all()

    return [
        {
            "id": member.id,
            "project_id": member.project_id,
            "user_id": member.user_id,
            "assigned_by": member.assigned_by,
            "assigned_at": member.assigned_at,
            "full_name": user.full_name,
            "email": user.email,
            "is_active": user.is_active,
        }
        for member, user in rows
    ]

def remove_project_member(
    db: Session,
    project_id: int,
    user_id: int,
    current_user: User,
):

    ensure_admin(current_user)

    get_project(db, project_id, current_user)

    member = db.scalar(
        select(ProjectMember).where(
            ProjectMember.project_id == project_id,
            ProjectMember.user_id == user_id,
        )
    )

    if member is None:
        raise HTTPException(
            status_code=404,
            detail="Project member not found",
        )

    assigned_task = db.scalar(
        select(Task.id)
        .where(
            Task.project_id == project_id,
            Task.assigned_to == user_id,
        )
        .limit(1)
    )

    if assigned_task is not None:
        raise HTTPException(
            status_code=409,
            detail="Reassign developer tasks before removing member",
        )

    db.delete(member)
    db.commit()
