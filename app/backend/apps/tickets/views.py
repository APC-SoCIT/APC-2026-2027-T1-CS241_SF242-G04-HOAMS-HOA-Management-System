from rest_framework import generics, status
from rest_framework.exceptions import PermissionDenied
from rest_framework.pagination import PageNumberPagination
from rest_framework.parsers import FormParser, JSONParser, MultiPartParser
from rest_framework.response import Response

from .permissions import CanViewTickets, IsTicketManager, IsTicketResident, is_ticket_manager
from .selectors import detail_tickets, get_resident_profile, get_ticket_detail, list_tickets
from .serializers import (
    TicketDetailSerializer,
    TicketListSerializer,
    TicketSubmitSerializer,
    TicketUpdateWriteSerializer,
)
from .services import create_ticket, update_ticket


class TicketPagination(PageNumberPagination):
    page_size = 50
    page_size_query_param = "page_size"
    max_page_size = 200


class TicketViewMixin:
    """Staff and board members see every ticket; a resident sees only their own.

    A ticket outside the viewer's scope is simply not in the queryset, so it is a 404
    (the same as a missing id), never a 403 that confirms it exists.
    """

    # Multipart when files are attached, JSON for text-only requests.
    parser_classes = [MultiPartParser, FormParser, JSONParser]

    def resident_scope(self):
        """None for ticket managers (every ticket), otherwise the signed-in resident."""
        user = self.request.user
        return None if is_ticket_manager(user) else user

    def detail_response(self, ticket_id, *, status_code=status.HTTP_200_OK):
        # Re-read through the selector so the timeline and attachments are loaded.
        ticket = get_ticket_detail(ticket_id=ticket_id)
        data = TicketDetailSerializer(ticket, context=self.get_serializer_context()).data
        return Response(data, status=status_code)


class TicketListCreateView(TicketViewMixin, generics.ListCreateAPIView):
    """
    GET  /api/tickets/  Staff and board members: every ticket. Residents: their own.
                        Newest first. Optional filters: status, priority, category.
    POST /api/tickets/  Submit a concern (residents). Multipart when files are attached.
    """

    pagination_class = TicketPagination

    def get_permissions(self):
        if self.request.method == "POST":
            return [IsTicketResident()]
        return [CanViewTickets()]

    def get_serializer_class(self):
        if self.request.method == "POST":
            return TicketSubmitSerializer
        return TicketListSerializer

    def get_queryset(self):
        params = self.request.query_params
        return list_tickets(
            resident_user=self.resident_scope(),
            status=params.get("status"),
            priority=params.get("priority"),
            category=params.get("category"),
        )

    def create(self, request, *args, **kwargs):
        resident = get_resident_profile(user=request.user)
        if resident is None:
            raise PermissionDenied("Your account has no resident profile, so it can't submit tickets.")

        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        ticket = create_ticket(resident=resident, data=serializer.validated_data)
        return self.detail_response(ticket.pk, status_code=status.HTTP_201_CREATED)


class TicketDetailView(TicketViewMixin, generics.RetrieveUpdateAPIView):
    """
    GET   /api/tickets/<id>/  Staff and board members: any ticket. Residents: their own.
    PATCH /api/tickets/<id>/  Update (administrative staff, board members).
                              Multipart when files are attached.
    """

    serializer_class = TicketDetailSerializer
    # No PUT: updates are partial, as in the other apps.
    http_method_names = ["get", "patch", "head", "options"]

    def get_permissions(self):
        if self.request.method == "PATCH":
            return [IsTicketManager()]
        return [CanViewTickets()]

    def get_queryset(self):
        return detail_tickets(resident_user=self.resident_scope())

    def partial_update(self, request, *args, **kwargs):
        serializer = TicketUpdateWriteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        update_ticket(ticket_id=kwargs["pk"], editor=request.user, data=serializer.validated_data)
        return self.detail_response(kwargs["pk"])
