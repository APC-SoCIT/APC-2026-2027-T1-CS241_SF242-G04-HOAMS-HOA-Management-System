from django.utils import timezone
from rest_framework import serializers

from .models import Property


class PropertySerializer(serializers.ModelSerializer):
    # Convenience read-only fields from the linked Resident -> User models
    owner_name = serializers.SerializerMethodField()
    owner_email = serializers.EmailField(source="owner.user.email", read_only=True, default=None)
    occupancy_status_display = serializers.CharField(source="get_occupancy_status_display", read_only=True)

    class Meta:
        model = Property
        fields = [
            "id",
            "block_and_lot",
            "street_address",
            "owner",  # Accepts Resident PK on write
            "owner_name",  # Friendly read-only name
            "owner_email",  # Friendly read-only email
            "occupancy_status",
            "occupancy_status_display",
            "created_at",
            "updated_at",
        ]
        # rent_listed_at is managed by validate() below, never set by the client.
        read_only_fields = ["created_at", "updated_at"]

    def get_owner_name(self, obj):
        # User has no get_full_name(), so the old source="owner.user.get_full_name"
        # raised AttributeError, which `default=None` silently turned into None.
        if obj.owner is None:
            return None
        user = obj.owner.user
        return f"{user.first_name} {user.last_name}".strip()

    def validate_block_and_lot(self, value):
        value = value.strip()
        duplicates = Property.objects.filter(block_and_lot__iexact=value)
        if self.instance is not None:
            duplicates = duplicates.exclude(pk=self.instance.pk)
        if duplicates.exists():
            raise serializers.ValidationError(
                "A property with this block and lot already exists.", code="unique"
            )
        return value
