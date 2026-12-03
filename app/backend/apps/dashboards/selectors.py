from dataclasses import dataclass

from django.db.models import Exists, OuterRef

from apps.announcements.models import Announcement, AnnouncementView
from apps.announcements.permissions import visible_access_levels
from apps.announcements.selectors import list_announcements
from apps.tickets.models import ConcernTicket, ConcernTicketUpdate, Status
from apps.tickets.selectors import list_tickets

RECENT_ANNOUNCEMENT_LIMIT = 3
RECENT_ACTIVITY_LIMIT = 10

# "Pending" on the dashboard means "not finished yet": a ticket is "new" until staff pick it up and
# "pending" while they work on it. Leaving "new" out would make a concern vanish from the
# dashboard right after it is submitted. Same rule as ONGOING_STATUSES in the frontend.
PENDING_CONCERN_STATUSES = (Status.NEW, Status.PENDING)


@dataclass(frozen=True)
class ResidentDashboard:
    recent_announcements: list[Announcement]
    recent_activity: list[ConcernTicketUpdate]
    concerns: list[ConcernTicket]


def list_unviewed_announcements(*, user, limit: int = RECENT_ANNOUNCEMENT_LIMIT) -> list[Announcement]:
    """The newest announcements the user is allowed to read and has not opened yet.

    Opening an announcement logs an AnnouncementView for the user (once), so "not viewed" is the
    absence of that row. Visibility follows the same access-level rule as the announcement board.
    """
    viewed = AnnouncementView.objects.filter(announcement=OuterRef("pk"), user=user)
    queryset = list_announcements(access_levels=visible_access_levels(user)).exclude(Exists(viewed))
    return list(queryset[:limit])


def list_recent_ticket_updates(*, user, limit: int = RECENT_ACTIVITY_LIMIT) -> list[ConcernTicketUpdate]:
    """The newest timeline entries (staff remarks and status changes) on the user's own tickets."""
    queryset = (
        ConcernTicketUpdate.objects.filter(ticket__resident__user=user)
        .select_related("ticket")
        .order_by("-created_at", "-id")  # `id` breaks ties between updates in the same instant
    )
    return list(queryset[:limit])


def list_pending_concerns(*, user) -> list[ConcernTicket]:
    """Every unfinished ticket the user submitted, newest first. Not capped."""
    # list_tickets is where "a resident sees only their own tickets" is written down.
    return list(list_tickets(resident_user=user).filter(status__in=PENDING_CONCERN_STATUSES))


def get_resident_dashboard(*, user) -> ResidentDashboard:
    return ResidentDashboard(
        recent_announcements=list_unviewed_announcements(user=user),
        recent_activity=list_recent_ticket_updates(user=user),
        concerns=list_pending_concerns(user=user),
    )
