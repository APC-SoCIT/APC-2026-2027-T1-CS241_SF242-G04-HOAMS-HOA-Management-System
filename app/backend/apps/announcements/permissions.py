from rest_framework.permissions import BasePermission

# Module-level constants from users.models, not the User.STAFF_ROLES class attribute:
# that one also contains user_administrator, who is not an announcement manager.
from apps.users.models import RESIDENT_ROLES, STAFF_ROLES

from .models import AccessLevel

# administrative_staff + board_member: create, edit, delete, and see everything.
MANAGER_ROLES = STAFF_ROLES
# administrative_staff + board_member + resident: see community announcements.
COMMUNITY_ROLES = MANAGER_ROLES | RESIDENT_ROLES


def is_announcement_manager(user) -> bool:
    return bool(user and user.is_authenticated and user.get_role_set() & MANAGER_ROLES)


def visible_access_levels(user) -> list[str]:
    """The access levels this viewer may read. The single place the rule is written down.

    internal   staff and board members
    community  staff, board members and residents
    public     everyone, including people who are not signed in
    """
    if not (user and user.is_authenticated):
        return [AccessLevel.PUBLIC]

    roles = user.get_role_set()
    if roles & MANAGER_ROLES:
        return [AccessLevel.INTERNAL, AccessLevel.COMMUNITY, AccessLevel.PUBLIC]
    if roles & COMMUNITY_ROLES:
        return [AccessLevel.COMMUNITY, AccessLevel.PUBLIC]
    return [AccessLevel.PUBLIC]


class IsAnnouncementManager(BasePermission):
    """Allows administrative staff and board members."""

    def has_permission(self, request, view):
        return is_announcement_manager(request.user)
