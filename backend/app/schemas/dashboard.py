
from pydantic import BaseModel, Field

from app.models.user import UserRole
from app.schemas.activity import ActivityResponse


# User statistics

class UserStatistics(BaseModel):

    total_users: int = 0
    total_admins: int = 0
    total_managers: int = 0
    total_developers: int = 0
    active_users: int = 0
    inactive_users: int = 0


# Project statistics

class ProjectStatistics(BaseModel):

    total_projects: int = 0
    planned_projects: int = 0
    in_progress_projects: int = 0
    completed_projects: int = 0
    on_hold_projects: int = 0
    overdue_projects: int = 0


# Task statistics

class TaskStatistics(BaseModel):

    total_tasks: int = 0
    assigned_tasks: int = 0
    unassigned_tasks: int = 0
    pending_tasks: int = 0
    in_progress_tasks: int = 0
    in_review_tasks: int = 0
    completed_tasks: int = 0
    overdue_tasks: int = 0

    completion_percentage: float = Field(
        default=0.0,
        ge=0,
        le=100,
    )


# Task status chart

class TaskStatusDistribution(BaseModel):

    pending: int = 0
    in_progress: int = 0
    in_review: int = 0
    completed: int = 0


# Task priority chart

class TaskPriorityDistribution(BaseModel):

    low: int = 0
    medium: int = 0
    high: int = 0
    critical: int = 0


# Complete dashboard response

class DashboardResponse(BaseModel):

    role: UserRole

    user_statistics: UserStatistics | None = None

    project_statistics: ProjectStatistics

    task_statistics: TaskStatistics

    task_status_distribution: TaskStatusDistribution

    task_priority_distribution: TaskPriorityDistribution

    recent_activity: list[ActivityResponse] = Field(
        default_factory=list
    )
