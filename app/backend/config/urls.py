"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.conf import settings
from django.contrib import admin
from django.urls import include, path

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/users/", include("apps.users.urls")),
    path("api/properties/", include("apps.properties.urls")),
    path("api/residents/", include("apps.residents.urls")),
    path("api/registrations/", include("apps.registrations.urls")),
    path("api/announcements/", include("apps.announcements.urls")),
    path("api/documents/", include("apps.documents.urls")),
    path("api/tickets/", include("apps.tickets.urls")),
    path("api/notifications/", include("apps.notifications.urls")),
]

if settings.ANNOUNCEMENT_EMAILS_ENABLED:
    # Where Inngest calls back to run the announcement email functions: /api/inngest.
    # It is not a DRF view, so authentication is Inngest's own request signature check.
    import inngest.django

    from apps.notifications.client import inngest_client
    from apps.notifications.functions import FUNCTIONS

    urlpatterns.append(inngest.django.serve(inngest_client, FUNCTIONS))
