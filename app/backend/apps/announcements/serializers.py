from django.core.validators import FileExtensionValidator
from rest_framework import serializers

from .images import ALLOWED_IMAGE_EXTENSIONS, MAX_IMAGE_BYTES, MAX_IMAGES, image_url
from .models import Announcement, AnnouncementVersion
from .permissions import is_announcement_manager


def display_name(user):
    # User has no get_full_name(), so the old calls raised AttributeError (a 500).
    if user is None:
        return "Deleted User"
    return f"{user.first_name} {user.last_name}".strip()


class SignedImageUrlsMixin(serializers.Serializer):
    """`image_urls` holds storage keys; the API returns short-lived signed URLs."""

    image_urls = serializers.SerializerMethodField()

    def get_image_urls(self, obj):
        return [image_url(key) for key in obj.image_urls]


# ---------------------------------------------------------------- output


class BaseAnnouncementSerializer(SignedImageUrlsMixin, serializers.ModelSerializer):
    created_by_name = serializers.SerializerMethodField()
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)

        # access_level is only shown to the people who manage announcements
        # (staff and board members, not user administrators).
        request = self.context.get("request")
        if not (request and is_announcement_manager(request.user)):
            self.fields.pop("access_level", None)

    def get_created_by_name(self, obj):
        return display_name(obj.created_by)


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
            "updated_at",
        ]
        read_only_fields = fields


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
            "updated_at",
        ]
        read_only_fields = fields


# ----------------------------------------------------------------- input


class AnnouncementWriteSerializer(serializers.ModelSerializer):
    """Create and edit input. Accepts JSON, or multipart when images are attached.

    images        New files, added to the announcement's existing images.
    clear_images  Remove every existing image first (so images + clear_images replaces them).
    """

    images = serializers.ListField(
        child=serializers.ImageField(
            # ImageField makes Pillow open the file, so a renamed .exe fails here.
            validators=[FileExtensionValidator(ALLOWED_IMAGE_EXTENSIONS)]
        ),
        required=False,
        allow_empty=True,
        max_length=MAX_IMAGES,
        write_only=True,
    )
    clear_images = serializers.BooleanField(required=False, write_only=True)

    class Meta:
        model = Announcement
        fields = ["title", "content", "category", "priority", "access_level", "images", "clear_images"]

    def validate_images(self, files):
        for file in files:
            if file.size > MAX_IMAGE_BYTES:
                raise serializers.ValidationError(
                    f"Each image must be {MAX_IMAGE_BYTES // (1024 * 1024)} MB or smaller."
                )
        return files


# -------------------------------------------------------------- versions
# Not used by any endpoint yet; fixed so they work when a history endpoint is added.


class BaseAnnouncementVersionSerializer(SignedImageUrlsMixin, serializers.ModelSerializer):
    edited_by_name = serializers.SerializerMethodField()
    category_display = serializers.CharField(source="get_category_display", read_only=True)
    priority_display = serializers.CharField(source="get_priority_display", read_only=True)

    def get_edited_by_name(self, obj):
        return display_name(obj.edited_by)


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
            "edited_at",
        ]
        read_only_fields = fields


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
            "edited_at",
        ]
        read_only_fields = fields
