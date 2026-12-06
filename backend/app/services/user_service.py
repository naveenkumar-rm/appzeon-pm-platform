
from math import ceil

from fastapi import HTTPException

from sqlalchemy import select, func, or_
from sqlalchemy.orm import Session
from sqlalchemy.exc import IntegrityError

from app.models.user import User, UserRole
from app.core.security import hash_password

from app.schemas.user import (
    UserCreate,
    UserUpdate,
)


def create_user(
    db: Session,
    data: UserCreate,
):

    existing_user = db.scalar(
        select(User).where(
            User.email == data.email
        )
    )

    if existing_user:
        raise HTTPException(
            status_code=409,
            detail="Email already registered",
        )

    user = User(
        full_name=data.full_name,
        email=data.email,
        hashed_password=hash_password(
            data.password
        ),
        role=data.role,
        is_active=True,
    )

    try:
        db.add(user)
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to create user",
        )

    return user


def get_user(
    db: Session,
    user_id: int,
):

    user = db.get(User, user_id)

    if user is None:
        raise HTTPException(
            status_code=404,
            detail="User not found",
        )

    return user


def list_users(
    db: Session,
    page: int = 1,
    page_size: int = 10,
    search: str | None = None,
    role: UserRole | None = None,
    is_active: bool | None = None,
):

    filters = []

    if search:
        pattern = f"%{search.strip()}%"

        filters.append(
            or_(
                User.full_name.ilike(pattern),
                User.email.ilike(pattern),
            )
        )

    if role is not None:
        filters.append(User.role == role)

    if is_active is not None:
        filters.append(
            User.is_active == is_active
        )

    total = db.scalar(
        select(func.count(User.id))
        .where(*filters)
    ) or 0

    users = db.scalars(
        select(User)
        .where(*filters)
        .order_by(User.id.desc())
        .offset((page - 1) * page_size)
        .limit(page_size)
    ).all()

    return {
        "items": users,
        "total": total,
        "page": page,
        "page_size": page_size,
        "total_pages": ceil(total / page_size),
    }


def update_user(
    db: Session,
    user_id: int,
    data: UserUpdate,
):

    user = get_user(db, user_id)

    if user.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Admin account cannot be modified here",
        )

    changes = data.model_dump(
        exclude_unset=True,
        exclude_none=True,
    )

    if (
        "role" in changes
        and changes["role"] != user.role
    ):
        raise HTTPException(
            status_code=409,
            detail="Role changes are currently disabled",
        )

    if "email" in changes:

        existing_user = db.scalar(
            select(User).where(
                User.email == changes["email"],
                User.id != user_id,
            )
        )

        if existing_user:
            raise HTTPException(
                status_code=409,
                detail="Email already registered",
            )

    for field, value in changes.items():
        setattr(user, field, value)

    try:
        db.commit()
        db.refresh(user)

    except IntegrityError:
        db.rollback()

        raise HTTPException(
            status_code=409,
            detail="Unable to update user",
        )

    return user


def update_user_status(
    db: Session,
    user_id: int,
    is_active: bool,
):

    user = get_user(db, user_id)

    if user.role == UserRole.ADMIN:
        raise HTTPException(
            status_code=403,
            detail="Admin status cannot be modified here",
        )

    user.is_active = is_active

    db.commit()
    db.refresh(user)

    return user
