
from datetime import datetime

from pydantic import (
    BaseModel,
    ConfigDict,
    Field,
    field_validator,
)


class CommentCreate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    task_id: int = Field(
        ge=1,
        le=2147483647,
    )

    content: str = Field(
        min_length=1,
        max_length=5000,
    )

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str):

        value = value.strip()

        if not value:
            raise ValueError(
                "Comment cannot be empty"
            )

        return value


class CommentUpdate(BaseModel):

    model_config = ConfigDict(extra="forbid")

    content: str = Field(
        min_length=1,
        max_length=5000,
    )

    @field_validator("content")
    @classmethod
    def validate_content(cls, value: str):

        value = value.strip()

        if not value:
            raise ValueError(
                "Comment cannot be empty"
            )

        return value


class CommentResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int
    task_id: int
    user_id: int
    content: str
    created_at: datetime
    updated_at: datetime


class CommentListResponse(BaseModel):

    items: list[CommentResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
