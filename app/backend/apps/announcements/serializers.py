from rest_framework import serializers

from .models import Announcement, AnnouncementVersion


class BaseAnnouncementSerializer(serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField(read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)
    access_level = serializers.CharField()

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        
        # Grab the request from the serializer context
        request = self.context.get('request')
        # Check if the user is missing, not logged in, or not staff/admin
        is_privileged = request and request.user.is_authenticated and request.user.is_staff
        # If they don't have the role, completely remove the field from the output
        if not is_privileged:
            self.fields.pop("access_level", None)

    def get_created_by_name(self, obj):
        if obj.created_by:
            return obj.created_by.get_full_name()
        return "Deleted User"


class AnnouncementListSerializer(BaseAnnouncementSerializer):
    class Meta:
        model = Announcement
        fields = [
            "id",
            "title",
            "category_display",
            "priority_display",
            "image_urls",
            "access_level",
            "created_by_name",
            "updated_at"
        ]
        read_only_fields = ["updated_at"]


class AnnouncementDetailSerializer(BaseAnnouncementSerializer):
    class Meta:
        model = Announcement
        fields = [
            "id",
            "title",
            "content",
            "category",
            "category_display",
            "priority",
            "priority_display",
            "image_urls",
            "access_level",
            "created_by_name",
            "created_at",
            "updated_at"
        ]
        read_only_fields = ["created_at", "updated_at"]


class BaseAnnouncementVersionSerializer(serializers.ModelSerializer):
    edited_by_name = serializers.SerializerMethodField(read_only=True)
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)

    def get_edited_by_name(self, obj):
        if obj.edited_by:
            return obj.edited_by.get_full_name()
        return "Deleted User"


class AnnouncementVersionListSerializer(BaseAnnouncementVersionSerializer):
    class Meta:
        model = AnnouncementVersion
        fields = [
            "id",
            "title",
            "category_display",
            "priority_display",
            "image_urls",
            "edited_by_name",
            "edited_at"
        ]
        read_only_fields = ["edited_at"]


class AnnouncementVersionDetailSerializer(BaseAnnouncementVersionSerializer):
    class Meta:
        model = AnnouncementVersion
        fields = [
            "id",
            "title",
            "content",
            "category",
            "category_display",
            "priority",
            "priority_display",
            "image_urls",
            "edited_by",
            "edited_by_name",
            "edited_at"
        ]
        read_only_fields = ["edited_at"]
