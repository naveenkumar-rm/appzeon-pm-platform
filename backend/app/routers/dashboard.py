
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.connection import get_db

from app.core.dependencies import get_current_user

from app.models.user import User

from app.schemas.dashboard import DashboardResponse

from app.services.dashboard_service import get_dashboard


router = APIRouter(
    prefix="/api/dashboard",
    tags=["Dashboard Analytics"],
)


@router.get(
    "",
    response_model=DashboardResponse,
)
def dashboard(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):

    return get_dashboard(
        db=db,
        current_user=current_user,
    )
