from rest_framework.permissions import BasePermission

from apps.users.models import UserRoleAssignment, UserRole


class IsUserAdministrator(BasePermission):
    """Allows access only to accounts with the user_administrator role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role_assignments.filter(
                role=UserRole.USER_ADMINISTRATOR
            ).exists()
        )


class IsSelfOrUserAdministrator(BasePermission):
    """A user may act on their own account; a user_administrator may act on any account."""

    def has_object_permission(self, request, view, obj):
        if request.user.role_assignments.filter(
            role=UserRole.USER_ADMINISTRATOR
        ).exists():
            return True
        return obj.id == request.user.id


class IsStaffRole(BasePermission):
    """administrative_staff, board_member, or user_administrator.

    Relies on request.user.is_staff, which works whether is_staff is a real
    field or the property derived from role.
    """

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated and request.user.is_staff)