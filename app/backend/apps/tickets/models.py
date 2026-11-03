from django.db import models
from django.core.validators import MinLengthValidator


class Category(models.TextChoices):
    TODO = "put-categories-here", "Put Categories Here"


class Priority(models.TextChoices):
    LOW = "low", "Low"
    MEDIUM = "medium", "Medium"
    HIGH = "high", "High"


class Status(models.TextChoices):
    NEW = "new", "New"
    PENDING = "pending", "Pending"
    RESOLVED = "resolved", "Resolved"
    CLOSED = "closed", "Closed"


class ConcernTicket(models.TextChoices):
    ticket_code = models.CharField(
        max_length=30,
        validators=[MinLengthValidator(30)],
        null=False,
        blank=False
    )
    resident = models.ForeignKey(
        "residents.Resident",
        null=True,
        blank=False,
        on_delete=models.SET_NULL
    )
    description = models.TextField(null=False, blank=False)
    ai_analysis_summary = models.TextField()
    category = models.CharField(max_length=20, choices=Category.choices)
    priority = models.CharField(max_length=10, choices=Priority.choices)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        null=False,
        default=Status.NEW
    )
    assigned_staff_id = models.ForeignKey(
        "users.User",
        null=True,
        blank=False,
        on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField()

    class Meta:
        db_table = "concern_tickets"
