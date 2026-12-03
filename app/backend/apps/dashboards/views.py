from rest_framework.response import Response
from rest_framework.views import APIView

from apps.tickets.permissions import IsTicketResident

from .selectors import get_resident_dashboard
from .serializers import ResidentDashboardSerializer


class ResidentDashboardView(APIView):
    """
    GET /api/dashboards/resident/  Everything the resident dashboard shows, in one response
                                   (residents only; everything is scoped to the signed-in user).

    assigned_unit         The unit assigned to the resident, or null if none has been assigned yet.
    recent_announcements  The 3 newest announcements the resident may read and has not opened.
    recent_activity       The 10 newest updates on the resident's own tickets, newest first.
    concerns              Every new or pending ticket the resident submitted, newest first.
    """

    permission_classes = [IsTicketResident]

    def get(self, request):
        dashboard = get_resident_dashboard(user=request.user)
        return Response(ResidentDashboardSerializer(dashboard).data)
