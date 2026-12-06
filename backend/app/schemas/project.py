
from datetime import date, datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
    model_validator,
)

from app.models.project import ProjectStatus


class ProjectCreate(BaseModel):

    name: str = Field(min_length=3, max_length=200)

    description: str | None = Field(
        default=None,
        max_length=5000,
    )

    status: ProjectStatus = ProjectStatus.PLANNED

    manager_id: int | None = Field(
        default=None,
        ge=1,
        le=2147483647,
    )

    start_date: date | None = None
    deadline: date | None = None

    @field_validator("name", mode="before")
    @classmethod
    def clean_name(cls, value):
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


class ProjectUpdate(BaseModel):

    name: str | None = Field(
        default=None,
        min_length=3,
        max_length=200,
    )

    description: str | None = Field(
        default=None,
        max_length=5000,
    )

    status: ProjectStatus | None = None

    start_date: date | None = None
    deadline: date | None = None

    @field_validator("name", mode="before")
    @classmethod
    def clean_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value


class ProjectManagerAssign(BaseModel):

    manager_id: int = Field(
        ge=1,
        le=2147483647,
    )


class ProjectMemberAdd(BaseModel):

    user_id: int = Field(
        ge=1,
        le=2147483647,
    )


class ProjectResponse(BaseModel):

    id: int
    name: str
    description: str | None
    status: ProjectStatus
    manager_id: int | None
    created_by: int
    start_date: date | None
    deadline: date | None
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class ProjectMemberResponse(BaseModel):

    id: int
    project_id: int
    full_name: str | None = None
    email: str | None = None
    is_active: bool | None = None
    user_id: int
    assigned_by: int
    assigned_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class ProjectListResponse(BaseModel):

    items: list[ProjectResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
