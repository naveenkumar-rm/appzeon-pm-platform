
from datetime import datetime

from pydantic import (
    BaseModel,
    EmailStr,
    ConfigDict,
    Field,
    field_validator,
)

from app.models.user import UserRole


class UserCreate(BaseModel):

    full_name: str = Field(
        min_length=2,
        max_length=150,
    )

    email: EmailStr = Field(max_length=255)

    password: str = Field(
        min_length=12,
        max_length=128,
    )

    role: UserRole = UserRole.DEVELOPER

    @field_validator("full_name", mode="before")
    @classmethod
    def clean_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        return value.strip().lower()

    @field_validator("role")
    @classmethod
    def validate_role(cls, value):
        if value == UserRole.ADMIN:
            raise ValueError(
                "Admin accounts must be created separately"
            )
        return value


class UserUpdate(BaseModel):

    full_name: str | None = Field(
        default=None,
        min_length=2,
        max_length=150,
    )

    email: EmailStr | None = Field(
        default=None,
        max_length=255,
    )

    role: UserRole | None = None

    @field_validator("full_name", mode="before")
    @classmethod
    def clean_name(cls, value):
        if isinstance(value, str):
            return value.strip()
        return value

    @field_validator("email")
    @classmethod
    def normalize_email(cls, value):
        if value is not None:
            return value.strip().lower()
        return value

    @field_validator("role")
    @classmethod
    def validate_role(cls, value):
        if value == UserRole.ADMIN:
            raise ValueError(
                "Cannot promote a user to Admin"
            )
        return value


class UserStatusUpdate(BaseModel):
    is_active: bool


class UserResponse(BaseModel):

    id: int
    full_name: str
    email: EmailStr
    role: UserRole
    is_active: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(
        from_attributes=True
    )


class UserListResponse(BaseModel):

    items: list[UserResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
