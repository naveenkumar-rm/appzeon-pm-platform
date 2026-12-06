
from typing import Literal

from fastapi import (
    APIRouter,
    Depends,
    Path,
    Query,
    Response,
)

from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user

from app.core.permissions import (
    require_admin_or_manager,
    require_developer,
)

from app.models.user import User
from app.models.task import TaskStatus, TaskPriority

from app.schemas.task import (
    TaskCreate,
    TaskUpdate,
    TaskAssign,
    TaskStatusUpdate,
    TaskProgressUpdate,
    TaskReview,
    TaskResponse,
    TaskListResponse,
)

from app.services import task_service


router = APIRouter(
    prefix="/api/tasks",
    tags=["Task Management"],
)


@router.post(
    "",
    response_model=TaskResponse,
    status_code=201,
)
def create_task(
    data: TaskCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_admin_or_manager
    ),
):

    return task_service.create_task(
        db, data, current_user
    )


@router.get(
    "",
    response_model=TaskListResponse,
)
def list_tasks(
    page: int = Query(
        default=1, ge=1, le=1000000
    ),
    page_size: int = Query(
        default=10, ge=1, le=100
    ),
    search: str | None = Query(
        default=None, max_length=200
    ),
    status: TaskStatus | None = None,
    priority: TaskPriority | None = None,
    project_id: int | None = Query(
        default=None, ge=1, le=2147483647
    ),
    assigned_to: int | None = Query(
        default=None, ge=1, le=2147483647
    ),
    overdue: bool | None = None,
    sort_by: Literal[
        "newest",
        "deadline_asc",
        "deadline_desc",
    ] = "newest",
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    ),
):

    return task_service.list_tasks(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        search=search,
        status=status,
        priority=priority,
        project_id=project_id,
        assigned_to=assigned_to,
        overdue=overdue,
        sort_by=sort_by,
    )


@router.get(
    "/{task_id}",
    response_model=TaskResponse,
)
def get_task(
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        get_current_user
    ),
):

    return task_service.get_task(
        db, task_id, current_user
    )


@router.patch(
    "/{task_id}",
    response_model=TaskResponse,
)
def update_task(
    data: TaskUpdate,
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_admin_or_manager
    ),
):

    return task_service.update_task(
        db, task_id, data, current_user
    )


@router.patch(
    "/{task_id}/assign",
    response_model=TaskResponse,
)
def assign_task(
    data: TaskAssign,
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_admin_or_manager
    ),
):

    return task_service.assign_task(
        db,
        task_id,
        data.assigned_to,
        current_user,
    )


@router.patch(
    "/{task_id}/status",
    response_model=TaskResponse,
)
def update_task_status(
    data: TaskStatusUpdate,
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_developer
    ),
):

    return task_service.update_task_status(
        db,
        task_id,
        data.status,
        current_user,
    )


@router.patch(
    "/{task_id}/progress",
    response_model=TaskResponse,
)
def update_task_progress(
    data: TaskProgressUpdate,
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_developer
    ),
):

    return task_service.update_task_progress(
        db,
        task_id,
        data.progress,
        current_user,
    )


@router.post(
    "/{task_id}/review",
    response_model=TaskResponse,
)
def review_task(
    data: TaskReview,
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_admin_or_manager
    ),
):

    return task_service.review_task(
        db,
        task_id,
        data.approved,
        data.feedback,
        current_user,
    )


@router.delete(
    "/{task_id}",
    status_code=204,
    response_class=Response,
)
def delete_task(
    task_id: int = Path(
        ge=1, le=2147483647
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(
        require_admin_or_manager
    ),
):

    task_service.delete_task(
        db, task_id, current_user
    )

    return Response(status_code=204)
