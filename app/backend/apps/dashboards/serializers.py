from django.utils.text import Truncator
from rest_framework import serializers

from apps.properties.serializers import PropertySerializer
from apps.announcements.models import Announcement
from apps.announcements.serializers import CONTENT_SUMMARY_LENGTH, SignedImageUrlsMixin
from apps.tickets.models import ConcernTicket, ConcernTicketUpdate
from apps.tickets.serializers import PREVIEW_LENGTH


def description_preview(ticket: ConcernTicket) -> str:
    # Same shortening as the ticket list, so a concern reads the same everywhere.
    return Truncator(" ".join(ticket.description.split())).chars(PREVIEW_LENGTH)


class DashboardAnnouncementSerializer(SignedImageUrlsMixin, serializers.ModelSerializer):
    """An announcement card. No engagement fields: these are, by definition, not opened yet."""

    category_display = serializers.CharField(source="get_category_display", read_only=True)
    content_summary = serializers.SerializerMethodField()

    class Meta:
        model = Announcement
        fields = ["id", "title", "category_display", "content_summary", "image_urls", "created_at"]
        read_only_fields = fields

    def get_content_summary(self, obj) -> str:
        """`content` cut at CONTENT_SUMMARY_LENGTH characters, with "..." added if anything was cut."""
        if len(obj.content) <= CONTENT_SUMMARY_LENGTH:
            return obj.content
        return obj.content[:CONTENT_SUMMARY_LENGTH] + "..."


class DashboardActivitySerializer(serializers.ModelSerializer):
    """One ticket update, with just enough of its ticket to say what it was about.

    `status` is the ticket's status once the update was applied.
    """

    ticket_id = serializers.IntegerField(read_only=True)
    ticket_code = serializers.CharField(source="ticket.ticket_code", read_only=True)
    ticket_description_preview = serializers.SerializerMethodField()
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = ConcernTicketUpdate
        fields = [
            "id",
            "ticket_id",
            "ticket_code",
            "ticket_description_preview",
            "status",
            "status_display",
            "created_at",
        ]
        read_only_fields = fields

    def get_ticket_description_preview(self, obj) -> str:
        return description_preview(obj.ticket)


class DashboardConcernSerializer(serializers.ModelSerializer):
    """A row of the concerns table. `priority` is "" until staff triage the ticket.

    The AI's suggestions are never sent: they are for staff.
    """

    description_preview = serializers.SerializerMethodField()
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)
    status_display = serializers.CharField(source="get_status_display", read_only=True)

    class Meta:
        model = ConcernTicket
        fields = [
            "id",
            "ticket_code",
            "description_preview",
            "priority",
            "priority_display",
            "status",
            "status_display",
            "created_at",
        ]
        read_only_fields = fields

    def get_description_preview(self, obj) -> str:
        return description_preview(obj)


class ResidentDashboardSerializer(serializers.Serializer):
    assigned_unit = PropertySerializer(read_only=True, allow_null=True)
    recent_announcements = DashboardAnnouncementSerializer(many=True, read_only=True)
    recent_activity = DashboardActivitySerializer(many=True, read_only=True)
    concerns = DashboardConcernSerializer(many=True, read_only=True)
