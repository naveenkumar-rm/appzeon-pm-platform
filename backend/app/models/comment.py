
from sqlalchemy import (
    Column,
    Integer,
    Text,
    ForeignKey,
    DateTime,
    CheckConstraint,
    func,
)

from sqlalchemy.orm import relationship

from app.database.connection import Base
from app.models.user import User
from app.models.task import Task


class Comment(Base):
    __tablename__ = "comments"

    __table_args__ = (
        CheckConstraint(
            "length(trim(content)) > 0",
            name="ck_comment_content",
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
    )

    task_id = Column(
        Integer,
        ForeignKey(
            "tasks.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
        index=True,
    )

    content = Column(
        Text,
        nullable=False,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
        index=True,
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    task = relationship(
        "Task",
        foreign_keys=[task_id],
    )

    author = relationship(
        "User",
        foreign_keys=[user_id],
    )
