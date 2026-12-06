
from fastapi import (
    APIRouter,
    Depends,
    Query,
    Path,
    Response,
    status,
)

from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.dependencies import get_current_user
from app.core.permissions import require_admin
from app.models.user import User
from app.models.project import ProjectStatus

from app.schemas.project import (
    ProjectCreate,
    ProjectUpdate,
    ProjectResponse,
    ProjectListResponse,
    ProjectManagerAssign,
    ProjectMemberAdd,
    ProjectMemberResponse,
)

from app.services import project_service


router = APIRouter(
    prefix="/api/projects",
    tags=["Project Management"],
)


@router.post(
    "",
    response_model=ProjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_project(
    data: ProjectCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return project_service.create_project(
        db, data, current_user
    )


@router.get(
    "",
    response_model=ProjectListResponse,
)
def list_projects(
    page: int = Query(1, ge=1, le=1000000),
    page_size: int = Query(10, ge=1, le=100),
    search: str | None = Query(None, max_length=200),
    status: ProjectStatus | None = None,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return project_service.list_projects(
        db=db,
        current_user=current_user,
        page=page,
        page_size=page_size,
        search=search,
        status=status,
    )


@router.get(
    "/{project_id}",
    response_model=ProjectResponse,
)
def get_project(
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return project_service.get_project(
        db, project_id, current_user
    )


@router.patch(
    "/{project_id}",
    response_model=ProjectResponse,
)
def update_project(
    data: ProjectUpdate,
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return project_service.update_project(
        db, project_id, data, current_user
    )


@router.delete(
    "/{project_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_project(
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    project_service.delete_project(
        db, project_id, current_user
    )

    return Response(status_code=204)


@router.patch(
    "/{project_id}/manager",
    response_model=ProjectResponse,
)
def assign_manager(
    data: ProjectManagerAssign,
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return project_service.assign_manager(
        db,
        project_id,
        data.manager_id,
        current_user,
    )


@router.post(
    "/{project_id}/members",
    response_model=ProjectMemberResponse,
    status_code=status.HTTP_201_CREATED,
)
def add_member(
    data: ProjectMemberAdd,
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    return project_service.add_project_member(
        db,
        project_id,
        data.user_id,
        current_user,
    )


@router.get(
    "/{project_id}/members",
    response_model=list[ProjectMemberResponse],
)
def list_members(
    project_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return project_service.list_project_members(
        db, project_id, current_user
    )


@router.delete(
    "/{project_id}/members/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def remove_member(
    project_id: int = Path(..., ge=1, le=2147483647),
    user_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    project_service.remove_project_member(
        db,
        project_id,
        user_id,
        current_user,
    )

    return Response(status_code=204)
