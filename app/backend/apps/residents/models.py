from django.conf import settings
from django.db import models
from django.utils import timezone


class Resident(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="resident")
    registration_application = models.OneToOneField(
        "registrations.RegistrationApplication",
        null=True,
        blank=True,
        on_delete=models.SET_NULL,
        related_name="resident",
    )
    approved_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.PROTECT, related_name="approved_residents")
    approved_at = models.DateTimeField(default=timezone.now)
    move_in_date = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "residents"

    def __str__(self):
        return f"Resident: {self.user.email}"