
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict


class ActivityResponse(BaseModel):

    model_config = ConfigDict(
        from_attributes=True
    )

    id: int
    user_id: int | None
    project_id: int | None
    task_id: int | None

    action: str
    description: str

    old_value: dict[str, Any] | None
    new_value: dict[str, Any] | None

    created_at: datetime


class ActivityListResponse(BaseModel):

    items: list[ActivityResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
