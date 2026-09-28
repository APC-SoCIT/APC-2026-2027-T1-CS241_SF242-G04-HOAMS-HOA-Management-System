from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from django.db import transaction
import os

User = get_user_model()


class Command(BaseCommand):
    """Ensures at least one User Administrator exists. Creates one if none exists using environment variables."""

    def handle(self, *args, **options):
        admin_email = os.environ.get("USER_ADMIN_EMAIL")
        admin_password = os.environ.get("USER_ADMIN_PASSWORD")
        admin_first_name = os.environ.get("USER_ADMIN_FNAME", "")
        admin_last_name = os.environ.get("USER_ADMIN_LNAME", "")
        admin_middle_initial = os.environ.get("USER_ADMIN_MI", "")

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

        # Create the User Administrator
        with transaction.atomic():
            admin_user = User.objects.create_user(
                email=admin_email,
                password=admin_password,
                first_name=admin_first_name,
                last_name=admin_last_name,
                middle_initial=admin_middle_initial,
            )
            # Assign the user_administrator role
            from apps.users.models import UserRoleAssignment
            UserRoleAssignment.objects.create(
                user=admin_user, role=user_administrator_role
            )
            # Also make is_staff=True for admin access
            admin_user.is_staff = True
            admin_user.save(update_fields=["is_staff"])

        self.stdout.write(
            self.style.SUCCESS(
                f"Successfully created User Administrator: {admin_user.email}"
            )
        )