from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404

from .models import Payment
from .serializers import PaymentSerializer, AdditionalChargeSerializer
from .billing import calculate_booking_bill
from bookings.models import Booking
from accounts.permissions import (
    IsGuestOrReceptionistOrAdmin,
    IsReceptionistOrAdmin
)


# Allows guests and staff to view and create payments
class PaymentListCreateView(generics.ListCreateAPIView):
    serializer_class = PaymentSerializer
    permission_classes = [IsGuestOrReceptionistOrAdmin]

    # Guests see their own payments; staff can see all payments
    def get_queryset(self):
        user = self.request.user

        if user.role in ['admin', 'receptionist']:
            return Payment.objects.all().order_by('-paid_at')

        return Payment.objects.filter(
            booking__guest=user
        ).order_by('-paid_at')


# Allows guests to view their own bill and staff to view all bills
class BookingBillView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, booking_id):

        # Guests can only access their own booking
        if request.user.role == 'guest':
            booking = get_object_or_404(
                Booking,
                pk=booking_id,
                guest=request.user
            )

        # Only receptionists and admins can view other guests' bills
        elif request.user.role in ['admin', 'receptionist']:
            booking = get_object_or_404(Booking, pk=booking_id)

        else:
            return Response(
                {"error": "You do not have permission to view this bill."},
                status=status.HTTP_403_FORBIDDEN
            )

        # Calculate and return the booking's complete bill
        bill = calculate_booking_bill(booking)

        # Include the individual food orders in the invoice
        bill['food_orders'] = [
            {
                'item': order.menu_item.name,
                'quantity': order.quantity,
                'unit_price': order.price_snapshot,
                'subtotal': order.price_snapshot * order.quantity
            }
            for order in booking.food_orders.all()
        ]

        # Include individual extra charges in the invoice
        bill['additional_charges'] = [
            {
                'description': charge.description,
                'amount': charge.amount
            }
            for charge in booking.additional_charges.all()
        ]

        return Response(bill, status=status.HTTP_200_OK)


# Allows receptionists and admins to add extra charges
class AdditionalChargeCreateView(generics.CreateAPIView):
    serializer_class = AdditionalChargeSerializer
    permission_classes = [IsReceptionistOrAdmin]