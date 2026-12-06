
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
from app.models.user import User

from app.schemas.comment import (
    CommentCreate,
    CommentUpdate,
    CommentResponse,
    CommentListResponse,
)

from app.services import comment_service


router = APIRouter(
    prefix="/api/comments",
    tags=["Comment Management"],
)


# 1. Create comment

@router.post(
    "",
    response_model=CommentResponse,
    status_code=201,
)
def create_comment(
    data: CommentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return comment_service.create_comment(
        db=db,
        data=data,
        current_user=current_user,
    )


# 2. List task comments

@router.get(
    "/task/{task_id}",
    response_model=CommentListResponse,
)
def list_task_comments(
    task_id: int = Path(ge=1, le=2147483647),
    page: int = Query(default=1, ge=1, le=1000000),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return comment_service.list_task_comments(
        db=db,
        task_id=task_id,
        current_user=current_user,
        page=page,
        page_size=page_size,
    )


# 3. Get individual comment

@router.get(
    "/{comment_id}",
    response_model=CommentResponse,
)
def get_comment(
    comment_id: int = Path(ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return comment_service.get_comment(
        db=db,
        comment_id=comment_id,
        current_user=current_user,
    )


# 4. Update comment

@router.patch(
    "/{comment_id}",
    response_model=CommentResponse,
)
def update_comment(
    data: CommentUpdate,
    comment_id: int = Path(ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return comment_service.update_comment(
        db=db,
        comment_id=comment_id,
        data=data,
        current_user=current_user,
    )


# 5. Delete comment

@router.delete(
    "/{comment_id}",
    status_code=204,
)
def delete_comment(
    comment_id: int = Path(ge=1, le=2147483647),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    comment_service.delete_comment(
        db=db,
        comment_id=comment_id,
        current_user=current_user,
    )

    return Response(status_code=204)
