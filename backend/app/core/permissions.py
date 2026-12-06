
from fastapi import Depends, HTTPException, status

from app.core.dependencies import get_current_user
from app.models.user import User, UserRole


def require_roles(*allowed_roles: UserRole):

    def role_checker(
        current_user: User = Depends(get_current_user),
    ) -> User:

        if current_user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="You do not have permission to perform this action",
            )

        return current_user

    return role_checker


require_admin = require_roles(
    UserRole.ADMIN
)


require_project_manager = require_roles(
    UserRole.PROJECT_MANAGER
)


require_developer = require_roles(
    UserRole.DEVELOPER
)


require_admin_or_manager = require_roles(
    UserRole.ADMIN,
    UserRole.PROJECT_MANAGER,
)
