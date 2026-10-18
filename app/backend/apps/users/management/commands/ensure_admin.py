from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.contrib.auth.password_validation import validate_password
from django.db import transaction
from django.core.exceptions import ValidationError
import os

from decouple import config

from apps.common.validators import (
    validate_email_address,
    validate_middle_initial,
    validate_person_name,
)

User = get_user_model()


class Command(BaseCommand):
    """Ensures at least one User Administrator exists. Creates one if none exists using environment variables."""

    def handle(self, *args, **options):
        admin_email = config("USER_ADMIN_EMAIL", default=None)
        admin_password = config("USER_ADMIN_PASSWORD", default=None)
        admin_first_name = config("USER_ADMIN_FNAME", default="")
        admin_last_name = config("USER_ADMIN_LNAME", default="")
        admin_middle_initial = config("USER_ADMIN_MI", default="")

        if not admin_email or not admin_password:
            self.stderr.write(
                "ERROR: USER_ADMIN_EMAIL and USER_ADMIN_PASSWORD environment variables must be set."
            )
            return

        # Check if a User Administrator already exists
        user_administrator_role = User.Role.USER_ADMINISTRATOR
        existing_admin = (
            User.objects.filter(role_assignments__role=user_administrator_role)
            .distinct()
            .first()
        )

        if existing_admin:
            self.stdout.write(
                self.style.SUCCESS(
                    f"User Administrator already exists: {existing_admin.email}"
                )
            )
            return

        # Apply the same rules as the API so the DB CHECK constraints are never
        # the first thing to reject these values.
        checks = [
            ("USER_ADMIN_EMAIL", admin_email, validate_email_address),
            ("USER_ADMIN_PASSWORD", admin_password, validate_password),
            ("USER_ADMIN_FNAME", admin_first_name, validate_person_name),
            ("USER_ADMIN_LNAME", admin_last_name, validate_person_name),
        ]
        if admin_middle_initial:  # optional
            checks.append(("USER_ADMIN_MI", admin_middle_initial, validate_middle_initial))

        problems = []
        for env_name, value, validator in checks:
            try:
                validator(value)
            except ValidationError as exc:
                problems.extend(f"  {env_name}: {message}" for message in exc.messages)
        if problems:
            self.stderr.write("ERROR: cannot create the User Administrator:\n" + "\n".join(problems))
            return

        # Create the User Administrator
        with transaction.atomic():
            admin_user = User.objects.create_superuser(
                email=admin_email,
                password=admin_password,
                first_name=admin_first_name,
                last_name=admin_last_name,
                middle_initial=admin_middle_initial,
            )

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully created User Administrator: {admin_user.email}"
            )
        )