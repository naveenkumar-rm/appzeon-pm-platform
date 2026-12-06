
import enum

from sqlalchemy import (
    Column,
    Integer,
    String,
    Text,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    CheckConstraint,
    func,
)

from sqlalchemy.orm import relationship

from app.database.connection import Base
from app.models.user import User
from app.models.project import Project


class TaskStatus(str, enum.Enum):
    PENDING = "pending"
    IN_PROGRESS = "in_progress"
    IN_REVIEW = "in_review"
    COMPLETED = "completed"


class TaskPriority(str, enum.Enum):
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"


class Task(Base):
    __tablename__ = "tasks"

    __table_args__ = (
        CheckConstraint(
            "progress >= 0 AND progress <= 100",
            name="ck_task_progress",
        ),
    )

    id = Column(
        Integer,
        primary_key=True,
    )

    title = Column(
        String(200),
        nullable=False,
        index=True,
    )

    description = Column(
        Text,
        nullable=True,
    )

    project_id = Column(
        Integer,
        ForeignKey(
            "projects.id",
            ondelete="CASCADE",
        ),
        nullable=False,
        index=True,
    )

    assigned_to = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=True,
        index=True,
    )

    created_by = Column(
        Integer,
        ForeignKey("users.id"),
        nullable=False,
    )

    status = Column(
        Enum(
            TaskStatus,
            values_callable=lambda statuses: [
                status.value for status in statuses
            ],
        ),
        default=TaskStatus.PENDING,
        nullable=False,
        index=True,
    )

    priority = Column(
        Enum(
            TaskPriority,
            values_callable=lambda priorities: [
                priority.value for priority in priorities
            ],
        ),
        default=TaskPriority.MEDIUM,
        nullable=False,
        index=True,
    )

    progress = Column(
        Integer,
        default=0,
        nullable=False,
    )

    start_date = Column(Date, nullable=True)

    deadline = Column(Date, nullable=True, index=True)

    completed_at = Column(
        DateTime(timezone=True),
        nullable=True,
    )

    created_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )

    project = relationship(
        "Project",
        foreign_keys=[project_id],
    )

    assignee = relationship(
        "User",
        foreign_keys=[assigned_to],
    )

    creator = relationship(
        "User",
        foreign_keys=[created_by],
    )
