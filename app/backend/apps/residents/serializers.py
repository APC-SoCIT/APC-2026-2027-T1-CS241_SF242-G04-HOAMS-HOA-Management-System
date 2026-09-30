from rest_framework import serializers

from apps.residents.models import Resident

class ResidentSerializer(serializers.ModelSerializer):
    user_first_name = serializers.CharField(source="user.first_name", read_only=True)
    user_last_name = serializers.CharField(source="user.last_name", read_only=True)
    user_email = serializers.EmailField(source="user.email", read_only=True)
    user_phone = serializers.CharField(source="user.phone", read_only=True)
    unit_block_and_lot = serializers.CharField(source="unit.block_and_lot", read_only=True)
    unit_address = serializers.CharField(source="unit.street_address", read_only=True)

    class Meta:
        model = Resident
        fields = [
            "id",
            "user_first_name",
            "user_last_name",
            "user_email",
            "user_phone",
            "unit_block_and_lot",
            "unit_address",
            "move_in_date",
            "created_at",
            "updated_at",
        ]
