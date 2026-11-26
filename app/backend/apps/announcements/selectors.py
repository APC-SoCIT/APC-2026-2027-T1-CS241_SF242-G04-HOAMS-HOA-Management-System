from typing import List
from django.db.models import Count, OuterRef, QuerySet, Subquery
from .models import Announcement, AnnouncementVersion, AnnouncementView, AccessLevel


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
