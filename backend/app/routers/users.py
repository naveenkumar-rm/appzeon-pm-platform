
from fastapi import (
    APIRouter,
    Depends,
    Query,
    Path,
    status,
)

from sqlalchemy.orm import Session

from app.database.connection import get_db
from app.core.permissions import require_admin
from app.models.user import User, UserRole

from app.schemas.user import (
    UserCreate,
    UserUpdate,
    UserResponse,
    UserListResponse,
    UserStatusUpdate,
)

from app.services import user_service


router = APIRouter(
    prefix="/api/users",
    tags=["User Management"],
    dependencies=[Depends(require_admin)],
)


@router.post(
    "",
    response_model=UserResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_user(
    data: UserCreate,
    db: Session = Depends(get_db),
):
    return user_service.create_user(db, data)


@router.get(
    "",
    response_model=UserListResponse,
)
def list_users(
    page: int = Query(1, ge=1, le=1000000),
    page_size: int = Query(10, ge=1, le=100),
    search: str | None = Query(None, max_length=150),
    role: UserRole | None = None,
    is_active: bool | None = None,
    db: Session = Depends(get_db),
):
    return user_service.list_users(
        db=db,
        page=page,
        page_size=page_size,
        search=search,
        role=role,
        is_active=is_active,
    )


@router.get(
    "/{user_id}",
    response_model=UserResponse,
)
def get_user(
    user_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
):
    return user_service.get_user(db, user_id)


@router.patch(
    "/{user_id}",
    response_model=UserResponse,
)
def update_user(
    data: UserUpdate,
    user_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
):
    return user_service.update_user(
        db,
        user_id,
        data,
    )


@router.patch(
    "/{user_id}/status",
    response_model=UserResponse,
)
def update_user_status(
    data: UserStatusUpdate,
    user_id: int = Path(..., ge=1, le=2147483647),
    db: Session = Depends(get_db),
):
    return user_service.update_user_status(
        db,
        user_id,
        data.is_active,
    )
