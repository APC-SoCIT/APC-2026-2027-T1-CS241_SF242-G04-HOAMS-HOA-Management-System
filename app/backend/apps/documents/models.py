from django.db import models


class Category(models.TextChoices):
    BYLAW = "bylaw", "Bylaw"


class Document(models.Model):
    title = models.TextField(null=False, blank=False)
    description = models.TextField()
    category = models.CharField(max_length=16, choices=Category.choices, null=False, blank=False)
    file_url = models.TextField(null=False, blank=False)
    uploaded_by = models.ForeignKey(
        "users.User",
        null=True,
        blank=False,
        on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "documents"
