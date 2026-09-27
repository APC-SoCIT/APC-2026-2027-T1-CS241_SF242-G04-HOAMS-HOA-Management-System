from rest_framework import generics, permissions, status
from rest_framework.authtoken.models import Token
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.users.permissions import IsSelfOrUserAdministrator, IsUserAdministrator
from apps.users.selectors import get_user_by_id, list_users
from apps.users.serializers import (
    LoginSerializer,
    RoleUpdateSerializer,
    SignupSerializer,
    UserSerializer,
    UserUpdateSerializer,
)
from apps.users.services import assign_role, deactivate_user, update_user


class SignupView(generics.CreateAPIView):
    # AllowAny + defaults role to "resident" is a starting point for getting
    # auth working end to end. Before this is exposed publicly, restrict who
    # can create staff/board/admin accounts directly (route residents through
    # the future registration-application flow instead of this endpoint).
    serializer_class = SignupSerializer
    permission_classes = [permissions.AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        token, _ = Token.objects.get_or_create(user=user)
        return Response(
            {"user": UserSerializer(user).data, "token": token.key},
            status=status.HTTP_201_CREATED,
        )


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={"request": request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data["user"]
        token, _ = Token.objects.get_or_create(user=user)
        return Response({"user": UserSerializer(user).data, "token": token.key})


class LogoutView(APIView):
    def post(self, request):
        request.user.auth_token.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class UserListView(generics.ListAPIView):
    serializer_class = UserSerializer
    permission_classes = [IsUserAdministrator]

    def get_queryset(self):
        return list_users(
            role=self.request.query_params.get("role"),
            status=self.request.query_params.get("status"),
        )


class UserDetailView(generics.RetrieveAPIView):
    serializer_class = UserSerializer
    permission_classes = [permissions.IsAuthenticated, IsSelfOrUserAdministrator]

    def get_object(self):
        user = get_user_by_id(user_id=self.kwargs["pk"])
        self.check_object_permissions(self.request, user)
        return user


class UserUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated, IsSelfOrUserAdministrator]

    def patch(self, request, pk):
        user = get_user_by_id(user_id=pk)
        self.check_object_permissions(request, user)
        serializer = UserUpdateSerializer(data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        user = update_user(user=user, data=serializer.validated_data)
        return Response(UserSerializer(user).data)


class RoleAssignView(APIView):
    # Deliberately admin-only: only a user_administrator can change a role,
    # matching "assigning/removing user roles" from the original spec. Since
    # role is a single field now, assign and remove are the same operation.
    permission_classes = [IsUserAdministrator]

    def patch(self, request, pk):
        user = get_user_by_id(user_id=pk)
        serializer = RoleUpdateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = assign_role(user=user, role=serializer.validated_data["role"])
        return Response(UserSerializer(user).data)


class UserDeleteView(APIView):
    permission_classes = [IsUserAdministrator]

    def delete(self, request, pk):
        user = get_user_by_id(user_id=pk)
        deactivate_user(user=user)
        return Response(status=status.HTTP_204_NO_CONTENT)