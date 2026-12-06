
from datetime import date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.models.task import TaskStatus, TaskPriority


class TaskCreate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    title: str = Field(
        min_length=3,
        max_length=200,
    )

    description: str | None = Field(
        default=None,
        max_length=5000,
    )

    project_id: int = Field(
        ge=1,
        le=2147483647,
    )

    assigned_to: int | None = Field(
        default=None,
        ge=1,
        le=2147483647,
    )

    priority: TaskPriority = TaskPriority.MEDIUM

    start_date: date | None = None
    deadline: date | None = None

    @field_validator("title", mode="before")
    @classmethod
    def clean_title(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @model_validator(mode="after")
    def validate_dates(self):

        if (
            self.start_date
            and self.deadline
            and self.deadline < self.start_date
        ):
            raise ValueError(
                "Deadline cannot be before start date"
            )

        return self


class TaskUpdate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    title: str | None = Field(
        default=None,
        min_length=3,
        max_length=200,
    )

    description: str | None = Field(
        default=None,
        max_length=5000,
    )

    priority: TaskPriority | None = None

    start_date: date | None = None
    deadline: date | None = None

    @field_validator("title", mode="before")
    @classmethod
    def clean_title(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class TaskAssign(BaseModel):

    model_config = ConfigDict(extra="forbid")

    assigned_to: int = Field(
        ge=1,
        le=2147483647,
    )


class TaskStatusUpdate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    status: TaskStatus


class TaskProgressUpdate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    progress: int = Field(
        ge=0,
        le=100,
        strict=True,
    )


class TaskReview(BaseModel):

    model_config = ConfigDict(extra="forbid")

    approved: bool

    feedback: str | None = Field(
        default=None,
        max_length=2000,
    )

    @field_validator("feedback", mode="before")
    @classmethod
    def clean_feedback(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @model_validator(mode="after")
    def validate_feedback(self):

        if not self.approved and not self.feedback:
            raise ValueError(
                "Feedback is required when requesting changes"
            )

        return self


class TaskResponse(BaseModel):

    id: int
    title: str
    description: str | None
    project_id: int
    assigned_to: int | None
    created_by: int

    status: TaskStatus
    priority: TaskPriority

    progress: int

    start_date: date | None
    deadline: date | None

    completed_at: datetime | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class TaskListResponse(BaseModel):

    items: list[TaskResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
