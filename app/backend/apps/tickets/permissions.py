from rest_framework.permissions import BasePermission

# Module-level constants from users.models, not the User.STAFF_ROLES class attribute:
# that one also contains user_administrator, who does not handle tickets.
from apps.users.models import STAFF_ROLES, UserRole

# administrative_staff + board_member: see every ticket and update them.
MANAGER_ROLES = STAFF_ROLES


def is_ticket_manager(user) -> bool:
    return bool(user and user.is_authenticated and user.get_role_set() & MANAGER_ROLES)


def is_ticket_resident(user) -> bool:
    return bool(user and user.is_authenticated and UserRole.RESIDENT in user.get_role_set())


class IsTicketManager(BasePermission):
    """Allows administrative staff and board members."""

    def has_permission(self, request, view):
        return is_ticket_manager(request.user)


class IsTicketResident(BasePermission):
    """Allows accounts with the resident role."""

    def has_permission(self, request, view):
        return is_ticket_resident(request.user)


class CanViewTickets(BasePermission):
    """Allows staff, board members and residents. What each may see is decided by the
    queryset: managers get every ticket, residents only their own."""

    def has_permission(self, request, view):
        return is_ticket_manager(request.user) or is_ticket_resident(request.user)
