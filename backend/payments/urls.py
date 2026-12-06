from django.urls import path
from .views import (
    PaymentListCreateView,
    BookingBillView,
    AdditionalChargeCreateView
)


# URLs for payments, bills and extra charges
urlpatterns = [
    # View payments or record a new payment
    path('', PaymentListCreateView.as_view(), name='payment-list-create'),

    # View the complete bill for a booking
    path(
        'bill/<int:booking_id>/',
        BookingBillView.as_view(),
        name='booking-bill'
    ),

    # Add an extra charge to a booking
    path(
        'charges/',
        AdditionalChargeCreateView.as_view(),
        name='additional-charge-create'
    ),
]