from django.db import transaction
from rest_framework.exceptions import ValidationError

from apps.users.models import User, UserRole, UserStatus, RESIDENT_ROLES
from apps.users.models import User, UserStatus


@transaction.atomic
def register_user(*, email, password, first_name="", last_name="", middle_initial="", phone="", role="resident"):
    return User.objects.create_user(
        email=email,
        password=password,
        first_name=first_name,
        last_name=last_name,
        middle_initial=middle_initial,
        phone=phone,
        role=role,
    )


@transaction.atomic
def create_staff_account(*, email, password, first_name="", middle_initial="", last_name="", phone=""):
    return register_user(
        email=email,
        password=password,
        first_name=first_name,
        middle_initial=middle_initial,
        last_name=last_name,
        phone=phone,
        role=UserRole.ADMINISTRATIVE_STAFF,
    )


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
    if (user.role in RESIDENT_ROLES) != (role in RESIDENT_ROLES):
        raise ValidationError(
            {
                "role": "Roles can't be changed between resident-side (resident, board "
                        "member) and staff-side (administrative staff, user administrator). "
                        "Residents join through the application flow; staff accounts are "
                        "created by a user administrator."
            }
        )
    user.role = role
    user.save(update_fields=["role", "updated_at"])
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