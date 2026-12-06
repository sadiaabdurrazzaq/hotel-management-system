
from django.urls import path
from .views import (
    RoomListCreateView,
    RoomDetailView,
    RoomTypeListCreateView,
    RoomTypeDetailView,
    RoomAvailabilityView
)


# URLs for room management and availability search
urlpatterns = [
    path('', RoomListCreateView.as_view(), name='room-list-create'),

    # Search for available rooms using dates and guest count
    path('availability/', RoomAvailabilityView.as_view(), name='room-availability'),

    path('<int:pk>/', RoomDetailView.as_view(), name='room-detail'),

    path('types/', RoomTypeListCreateView.as_view(), name='room-type-list-create'),

    path('types/<int:pk>/', RoomTypeDetailView.as_view(), name='room-type-detail'),
]
