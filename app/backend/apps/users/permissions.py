from rest_framework.permissions import BasePermission

from apps.users.models import User, UserRole


ROLE_RANKS = {
    UserRole.USER_ADMINISTRATOR: 3,
    UserRole.BOARD_MEMBER: 2,
    UserRole.ADMINISTRATIVE_STAFF: 2,
    UserRole.RESIDENT: 1,
}


def get_user_privilege_rank(user) -> int:
    """Returns the highest numerical rank for a given user."""
    if not user or not user.is_authenticated:
        return 0
    
    # Superusers bypass standard role limits
    if user.is_superuser:
        return float('inf')  # Always highest

    # Fetch all assigned roles for the user
    user_roles = user.role_assignments.values_list('role', flat=True)
    
    # Return the maximum rank among their assigned roles
    ranks = [ROLE_RANKS.get(role, 0) for role in user_roles]
    return max(ranks, default=0)


def resolve_target_user(obj):
    """Return the User an object belongs to, or None if it cannot be resolved."""
    if isinstance(obj, User):
        return obj

    related_user = getattr(obj, "user", None)
    if isinstance(related_user, User):
        return related_user

    owner = getattr(obj, "owner", None)
    if isinstance(owner, User):
        return owner
    if owner is not None:
        owner_user = getattr(owner, "user", None)
        if isinstance(owner_user, User):
            return owner_user

    return None


class RequireHigherPrivilege(BasePermission):
    """
    Grants permission ONLY if request.user has a strictly HIGHER privilege 
    rank than the target object's rank.
    
    Denied if target is equal or higher privilege (including self).
    """

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        target_user = resolve_target_user(obj)
        if target_user is None:
            return False

        actor_rank = get_user_privilege_rank(request.user)
        target_rank = get_user_privilege_rank(target_user)

        # Strictly higher only: equal rank (including self) is denied.
        return actor_rank > target_rank


class IsResidentRole(BasePermission):
    """Allows access only to accounts with the resident role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role_assignments.filter(role=UserRole.RESIDENT).exists()
        )


class IsBoardMemberRole(BasePermission):
    """Allows access only to accounts with the board_member role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role_assignments.filter(role=UserRole.BOARD_MEMBER).exists()
        )


class IsAdministrativeStaffRole(BasePermission):
    """Allows access only to accounts with the administrative_staff role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role_assignments.filter(role=UserRole.ADMINISTRATIVE_STAFF).exists()
        )


class IsUserAdministratorRole(BasePermission):
    """Allows access only to accounts with the user_administrator role."""

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role_assignments.filter(role=UserRole.USER_ADMINISTRATOR).exists()
        )


class IsSelfRole(BasePermission):
    """Allows a user to act only on their own account (or a record linked to it).

    The target's user id is obj.pk for a User, or obj.user_id for objects that
    carry it (e.g. Resident). Any other object is denied.
    """

    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    def has_object_permission(self, request, view, obj):
        if not (request.user and request.user.is_authenticated):
            return False

        if isinstance(obj, User):
            target_user_id = obj.pk
        elif hasattr(obj, "user_id"):
            target_user_id = obj.user_id
        else:
            return False

        return target_user_id == request.user.pk
