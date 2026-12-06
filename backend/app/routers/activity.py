
from fastapi import (
    APIRouter,
    Depends,
    Path,
    Query,
)

from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.models.user import User

from app.schemas.activity import ActivityListResponse

from app.services import activity_service


router = APIRouter(
    prefix="/api/activity",
    tags=["Activity History"],
)


# 1. List accessible activity

@router.get(
    "",
    response_model=ActivityListResponse,
)
def list_activities(
    page: int = Query(default=1, ge=1, le=1000000),
    page_size: int = Query(default=10, ge=1, le=100),
    project_id: int | None = Query(
        default=None,
        ge=1,
        le=2147483647,
    ),
    task_id: int | None = Query(
        default=None,
        ge=1,
        le=2147483647,
    ),
    action: str | None = Query(
        default=None,
        max_length=100,
    ),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return activity_service.list_activities(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        project_id=project_id,
        task_id=task_id,
        action=action,
    )


# 2. List task activity

@router.get(
    "/task/{task_id}",
    response_model=ActivityListResponse,
)
def list_task_activities(
    task_id: int = Path(ge=1, le=2147483647),
    page: int = Query(default=1, ge=1, le=1000000),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return activity_service.list_task_activities(
        db=db,
        task_id=task_id,
        current_user=current_user,
        page=page,
        page_size=page_size,
    )


# 3. List project activity

@router.get(
    "/project/{project_id}",
    response_model=ActivityListResponse,
)
def list_project_activities(
    project_id: int = Path(ge=1, le=2147483647),
    page: int = Query(default=1, ge=1, le=1000000),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return activity_service.list_project_activities(
        db=db,
        project_id=project_id,
        current_user=current_user,
        page=page,
        page_size=page_size,
    )
