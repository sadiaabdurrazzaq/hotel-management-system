
from django.urls import path
from .views import (
    BookingListCreateView,
    BookingDetailView,
    CheckInView,
    CheckOutView
)


# URLs for booking, check-in and check-out operations
urlpatterns = [
    path('', BookingListCreateView.as_view(), name='booking-list-create'),

    path('<int:pk>/', BookingDetailView.as_view(), name='booking-detail'),

    # Receptionist/admin check-in and check-out endpoints
    path(
        '<int:pk>/check-in/',
        CheckInView.as_view(),
        name='booking-check-in'
    ),
    path(
        '<int:pk>/check-out/',
        CheckOutView.as_view(),
        name='booking-check-out'
    ),
]
