from django.contrib.auth import authenticate
from rest_framework import serializers

from apps.users.models import User, UserRole
from apps.users.services import create_staff_account


class UserSerializer(serializers.ModelSerializer):
    roles = serializers.SlugRelatedField(
        many=True,
        read_only=True,
        slug_field="role",
        source="role_assignments"
    )

    class Meta:
        model = User
        fields = [
            "id", "email", "first_name", "last_name", "middle_initial", "phone",
            "status", "is_active", "roles",
        ]
        read_only_fields = fields


class StaffAccountCreateSerializer(serializers.ModelSerializer):
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["email", "password", "first_name", "middle_initial", "last_name", "phone"]

    def create(self, validated_data):
        return create_staff_account(**validated_data)


class LoginSerializer(serializers.Serializer):
    email = serializers.EmailField()
    password = serializers.CharField(write_only=True)

    def validate(self, attrs):
        user = authenticate(
            request=self.context.get("request"),
            username=attrs["email"],
            password=attrs["password"],
        )
        if not user:
            raise serializers.ValidationError("Invalid email or password.")
        if not user.is_active:
            raise serializers.ValidationError("This account is not active.")
        attrs["user"] = user
        return attrs


class UserUpdateSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["first_name", "last_name", "phone"]


class RoleUpdateSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=UserRole.choices)

    def save(self, **kwargs):
        # The view is responsible for calling assign_role with the validated data
        return self.validated_data