from typing import List
from django.db.models import QuerySet
from .models import Announcement, AnnouncementVersion, AnnouncementView, AccessLevel


def list_announcements(access_levels: List[str] | None = None)-> QuerySet[Announcement]:
    if access_levels is None:
        access_levels = [choice[0] for choice in AccessLevel.choices]
    
    return Announcement.objects.filter(access_level__in=access_levels)
