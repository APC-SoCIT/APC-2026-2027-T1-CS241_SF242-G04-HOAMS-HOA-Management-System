from typing import List
from django.db.models import Count, Exists, OuterRef, QuerySet, Subquery
from apps.users.models import User, UserRoleAssignment, UserStatus
from .models import Announcement, AnnouncementVersion, AnnouncementView, AccessLevel
from .permissions import roles_for_access_level


def list_announcements(access_levels: List[str] | None = None)-> QuerySet[Announcement]:
    if access_levels is None:
        access_levels = [choice[0] for choice in AccessLevel.choices]
    
    # Newest first. `id` breaks ties so pages never repeat or skip an announcement.
    return Announcement.objects.filter(access_level__in=access_levels).order_by("-created_at", "-id")


def annotate_engagement(queryset: QuerySet[Announcement], user) -> QuerySet[Announcement]:
    queryset = queryset.annotate(view_count=Count("announcementview"))

    if user is not None and user.is_authenticated:
        own_view = AnnouncementView.objects.filter(announcement=OuterRef("pk"), user=user)
        queryset = queryset.annotate(react=Subquery(own_view.values("react_type")[:1]))

    return queryset


def list_recipient_ids(access_level: str, *, after_id: int = 0, limit: int) -> list[int]:
    """One page of the people to email about an announcement with `access_level`.

    Active accounts allowed to read that level (see roles_for_access_level), in id order,
    starting after `after_id`. Pass the last id of the previous page to get the next one;
    an empty list means there are no more. Paging by id instead of OFFSET keeps every page
    equally cheap, and it stays correct if accounts are added or deactivated mid-way.
    """
    users = User.objects.filter(status=UserStatus.ACTIVE, pk__gt=after_id)

    roles = roles_for_access_level(access_level)
    if roles is not None:
        users = users.filter(Exists(UserRoleAssignment.objects.filter(user=OuterRef("pk"), role__in=roles)))

    return list(users.order_by("pk").values_list("pk", flat=True)[:limit])
