from django.db import models
from django.contrib.postgres.fields import ArrayField

from apps.common.storage import get_file_storage, announcement_image_upload_to


class Category(models.TextChoices):
    INFO = "info", "Info"
    REMINDER = "reminder", "Reminder"


class Priority(models.TextChoices):
    LOW = "low", "Low"
    MEDIUM = "medium", "Medium"
    HIGH = "high", "High"


class Announcement(models.Model):
    title = models.CharField(max_length=100)
    content = models.TextField()
    category = models.CharField(max_length=20, choices=Category.choices, default=Category.INFO)
    priority = models.CharField(max_length=10, choices=Priority.choices, default=Priority.MEDIUM)
    image_urls = ArrayField(
        models.ImageField(storage=get_file_storage, upload_to=announcement_image_upload_to, max_length=500),
        blank=True,
        default=list
    )
    created_by = models.ForeignKey(
        "users.User",
        null=False,
        blank=False,
        on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "announcements"

    def __str__(self):
        return self.title
