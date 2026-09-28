from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.users.models import User, UserRole, UserStatus, RESIDENT_ROLES, UserRoleAssignment


@transaction.atomic
def register_user(*, email, password, first_name="", last_name="", middle_initial="", phone=""):
    user = User.objects.create_user(
        email=email,
        password=password,
        first_name=first_name,
        middle_initial=middle_initial,
        last_name=last_name,
        phone=phone,
    )
    # Assign default resident role
    UserRoleAssignment.objects.create(user=user, role=UserRole.RESIDENT)
    return user


@transaction.atomic
def create_staff_account(*, email, password, first_name="", middle_initial="", last_name="", phone=""):
    user = User.objects.create_user(
        email=email,
        password=password,
        first_name=first_name,
        middle_initial=middle_initial,
        last_name=last_name,
        phone=phone,
    )
    # Assign administrative staff role to staff accounts
    UserRoleAssignment.objects.create(user=user, role=UserRole.ADMINISTRATIVE_STAFF)
    return user


@transaction.atomic
def update_user(*, user: User, data: dict) -> User:
    allowed_fields = ["first_name", "last_name", "middle_initial", "phone"]
    updated_fields = []
    for field in allowed_fields:
        if field in data:
            setattr(user, field, data[field])
            updated_fields.append(field)
    if updated_fields:
        user.save(update_fields=updated_fields + ["updated_at"])
    return user


@transaction.atomic
def assign_role(*, user: User, role: str) -> User:
    if (user.role_assignments.filter(
        role__in=RESIDENT_ROLES
    ).exists()) != (UserRole(role).role in RESIDENT_ROLES):
        raise ValidationError(
            {
                "role": "Roles can't be changed between resident-side (resident, board "
                        "member) and staff-side (administrative staff, user administrator). "
                        "Residents join through the application flow; staff accounts are "
                        "created by a user administrator."
            }
        )
    # Remove existing role assignments and assign new one
    user.role_assignments.all().delete()
    UserRoleAssignment.objects.create(user=user, role=role)
    return user


@transaction.atomic
def deactivate_user(*, user: User) -> User:
    """Soft-deletes by marking the account inactive rather than removing the row,
    since users are referenced by residents, concern_tickets, announcements, and
    documents elsewhere in the schema."""
    user.status = UserStatus.INACTIVE
    user.is_active = False
    user.save(update_fields=["status", "is_active", "updated_at"])
    return user