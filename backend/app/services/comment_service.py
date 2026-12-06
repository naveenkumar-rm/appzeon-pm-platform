
from math import ceil

from fastapi import HTTPException
from sqlalchemy import select, func
from sqlalchemy.orm import Session

from app.models.comment import Comment
from app.models.user import User, UserRole

from app.schemas.comment import (
    CommentCreate,
    CommentUpdate,
)

from app.services.task_service import get_task


# 1. Create comment

def create_comment(
    db: Session,
    data: CommentCreate,
    current_user: User,
):

    task = get_task(
        db,
        data.task_id,
        current_user,
    )

    comment = Comment(
        task_id=task.id,
        user_id=current_user.id,
        content=data.content,
    )

    db.add(comment)
    db.commit()
    db.refresh(comment)

    return comment


# 2. Get individual comment

def get_comment(
    db: Session,
    comment_id: int,
    current_user: User,
):

    comment = db.get(
        Comment,
        comment_id,
    )

    if comment is None:
        raise HTTPException(
            status_code=404,
            detail="Comment not found",
        )

    get_task(
        db,
        comment.task_id,
        current_user,
    )

    return comment


# 3. List task comments

def list_task_comments(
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

    total = db.scalar(
        select(func.count(Comment.id))
        .where(Comment.task_id == task_id)
    ) or 0

    comments = db.scalars(
        select(Comment)
        .where(Comment.task_id == task_id)
        .order_by(
            Comment.created_at.asc(),
            Comment.id.asc(),
        )
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return {
        "items": comments,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size),
    }


# 4. Update own comment

def update_comment(
    db: Session,
    comment_id: int,
    data: CommentUpdate,
    current_user: User,
):

    comment = get_comment(
        db,
        comment_id,
        current_user,
    )

    if comment.user_id != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="You can only edit your own comments",
        )

    comment.content = data.content

    db.commit()
    db.refresh(comment)

    return comment


# 5. Delete comment

def delete_comment(
    db: Session,
    comment_id: int,
    current_user: User,
):

    comment = get_comment(
        db,
        comment_id,
        current_user,
    )

    if (
        comment.user_id != current_user.id
        and current_user.role != UserRole.ADMIN
    ):
        raise HTTPException(
            status_code=403,
            detail="You cannot delete this comment",
        )

    db.delete(comment)
    db.commit()
