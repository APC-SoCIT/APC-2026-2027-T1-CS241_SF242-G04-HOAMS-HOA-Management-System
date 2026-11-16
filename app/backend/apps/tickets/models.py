from django.db import models
from django.core.validators import MinLengthValidator

from apps.common.validators import validate_number_only
from apps.common.storage import get_file_storage, ticket_attachment_upload_to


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


class ConcernTicket(models.Model):
    ticket_code = models.CharField(
        max_length=30,
        validators=[MinLengthValidator(30), validate_number_only],
        unique=True,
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
    category = models.CharField(max_length=20, choices=Category.choices, blank=True, default="")
    priority = models.CharField(max_length=10, choices=Priority.choices, blank=True, default="")

    ai_analysis_summary = models.TextField(blank=True, default="")
    ai_suggested_category = models.CharField(max_length=20, choices=Category.choices, blank=True, default="")
    ai_suggested_priority = models.CharField(max_length=10, choices=Priority.choices, blank=True, default="")
    
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        null=False,
        default=Status.NEW
    )
    assigned_staff = models.ForeignKey(
        "users.User",
        null=True,
        blank=True,
        on_delete=models.SET_NULL
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    resolved_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        db_table = "concern_tickets"

    def __str__(self):
        return self.ticket_code


class ConcernTicketUpdate(models.Model):
    """One entry in a ticket's timeline: staff remarks and/or a status change."""

    ticket = models.ForeignKey(
        "tickets.ConcernTicket",
        null=False,
        blank=False,
        on_delete=models.CASCADE,
        related_name="updates"
    )
    author = models.ForeignKey(
        "users.User",
        null=True,
        blank=False,
        on_delete=models.SET_NULL
    )
    remarks = models.TextField(null=False, blank=True)
    status = models.CharField(
        max_length=10,
        choices=Status.choices,
        null=False,
        default=Status.PENDING
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        db_table = "concern_ticket_updates"


class TicketAttachments(models.Model):
    ticket = models.ForeignKey(
        "tickets.ConcernTicket",
        blank=False,
        on_delete=models.CASCADE,
        related_name="attachments"
    )
    update = models.ForeignKey(
        "tickets.ConcernTicketUpdate",
        null=True,
        blank=True,
        on_delete=models.CASCADE,
        related_name="attachments"
    )
    file_url = models.ImageField(upload_to=ticket_attachment_upload_to, storage=get_file_storage, max_length=500)
    uploaded_at = models.DateTimeField(auto_now_add=True)
