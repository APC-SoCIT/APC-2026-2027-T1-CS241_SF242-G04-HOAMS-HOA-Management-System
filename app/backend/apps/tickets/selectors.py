from django.db.models import Prefetch, QuerySet
from django.shortcuts import get_object_or_404

from apps.residents.models import Resident

from .models import ConcernTicket, ConcernTicketUpdate, TicketAttachments, TicketCategory


def get_resident_profile(*, user) -> Resident | None:
    return Resident.objects.filter(user=user).first()


def _tickets() -> QuerySet[ConcernTicket]:
    return ConcernTicket.objects.select_related("resident__user", "assigned_staff", "category")


def list_tickets(
    *,
    resident_user=None,
    status: str | None = None,
    priority: str | None = None,
    category: str | None = None,
) -> QuerySet[ConcernTicket]:
    """Newest first. `resident_user` limits the list to that user's own tickets;
    leave it None to list every ticket. `category` is a category slug."""
    qs = _tickets()
    if resident_user is not None:
        qs = qs.filter(resident__user=resident_user)
    if status:
        qs = qs.filter(status=status)
    if priority:
        qs = qs.filter(priority=priority)
    if category:
        qs = qs.filter(category__slug=category)
    return qs.order_by("-created_at", "-id")


def list_categories(*, active: bool | None = None) -> QuerySet[TicketCategory]:
    """By name. `active` limits the list to active (True) or hidden (False) categories."""
    qs = TicketCategory.objects.all()
    if active is not None:
        qs = qs.filter(is_active=active)
    return qs


def detail_tickets(*, resident_user=None) -> QuerySet[ConcernTicket]:
    """Tickets with their timeline and attachments loaded, for the detail serializer.

    `submission_attachments` are the files the resident attached when submitting;
    each update carries its own attachments (e.g. photos of the fix).
    """
    qs = _tickets().prefetch_related(
        Prefetch(
            "attachments",
            queryset=TicketAttachments.objects.filter(update__isnull=True).order_by("uploaded_at", "id"),
            to_attr="submission_attachments",
        ),
        Prefetch(
            "updates",
            queryset=ConcernTicketUpdate.objects.select_related("author")
            .prefetch_related(
                Prefetch("attachments", queryset=TicketAttachments.objects.order_by("uploaded_at", "id"))
            )
            .order_by("created_at", "id"),
        ),
    )
    if resident_user is not None:
        qs = qs.filter(resident__user=resident_user)
    return qs


def get_ticket_detail(*, ticket_id) -> ConcernTicket:
    # get_object_or_404 so an unknown id is a 404, not a 500.
    return get_object_or_404(detail_tickets(), pk=ticket_id)
