from django.urls import path

from apps.properties import views

app_name = "properties"

urlpatterns = [
    path("", views.PropertyListCreateView.as_view(), name="property-list"),
    path("<int:pk>/", views.PropertyDetailView.as_view(), name="property-detail"),
]
