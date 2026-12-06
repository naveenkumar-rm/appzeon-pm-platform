
from fastapi import HTTPException

from app.models.user import User, UserRole

from app.core.permissions import (
    require_admin,
    require_project_manager,
    require_developer,
    require_admin_or_manager,
)


users = {
    role: User(
        id=index,
        full_name=role.value,
        role=role,
        is_active=True,
    )
    for index, role in enumerate(UserRole, start=1)
}


tests = [
    ("Admin accessing admin", require_admin,
     UserRole.ADMIN, True),

    ("Manager accessing admin", require_admin,
     UserRole.PROJECT_MANAGER, False),

    ("Developer accessing admin", require_admin,
     UserRole.DEVELOPER, False),

    ("Manager accessing manager", require_project_manager,
     UserRole.PROJECT_MANAGER, True),

    ("Developer accessing developer", require_developer,
     UserRole.DEVELOPER, True),

    ("Developer accessing manager", require_project_manager,
     UserRole.DEVELOPER, False),

    ("Admin accessing shared endpoint", require_admin_or_manager,
     UserRole.ADMIN, True),

    ("Manager accessing shared endpoint", require_admin_or_manager,
     UserRole.PROJECT_MANAGER, True),

    ("Developer accessing shared endpoint", require_admin_or_manager,
     UserRole.DEVELOPER, False),
]


passed = 0

for name, checker, role, expected in tests:

    try:
        checker(users[role])
        allowed = True

    except HTTPException as exc:
        assert exc.status_code == 403
        allowed = False

    success = allowed == expected

    if success:
        passed += 1

    print(f"{'PASS' if success else 'FAIL'}: {name}")


print(f"\nRESULT: {passed}/{len(tests)} TESTS PASSED")

if passed != len(tests):
    raise SystemExit(1)
