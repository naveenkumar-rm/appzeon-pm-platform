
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
    func,
)

from sqlalchemy.orm import relationship

from app.database.connection import Base
from app.models.user import User


class ProjectStatus(str, enum.Enum):
    PLANNED = "planned"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    ON_HOLD = "on_hold"


class Project(Base):
    __tablename__ = "projects"

    id = Column(
        Integer,
        primary_key=True,
    )

    name = Column(
        String(200),
        nullable=False,
        index=True,
    )

    description = Column(
        Text,
        nullable=True,
    )

    status = Column(
        Enum(
            ProjectStatus,
            values_callable=lambda statuses: [
                status.value for status in statuses
            ],
        ),
        default=ProjectStatus.PLANNED,
        nullable=False,
        index=True,
    )

    manager_id = Column(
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

    start_date = Column(
        Date,
        nullable=True,
    )

    deadline = Column(
        Date,
        nullable=True,
        index=True,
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

    manager = relationship(
        "User",
        foreign_keys=[manager_id],
    )

    creator = relationship(
        "User",
        foreign_keys=[created_by],
    )
