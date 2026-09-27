from rest_framework.permissions import BasePermission

from apps.users.models import UserRole


class IsUserAdministrator(BasePermission):
    """Allows access only to accounts with the user_administrator role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == UserRole.USER_ADMINISTRATOR
        )


class IsSelfOrUserAdministrator(BasePermission):
    """A user may act on their own account; a user_administrator may act on any account."""

    def has_object_permission(self, request, view, obj):
        if request.user.role == UserRole.USER_ADMINISTRATOR:
            return True
        return obj.id == request.user.id