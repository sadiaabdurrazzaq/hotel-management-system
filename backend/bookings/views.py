
from rest_framework import generics
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone

from .models import Booking
from .serializers import BookingSerializer
from rooms.models import Room
from housekeeping.models import HousekeepingTask
from accounts.permissions import (
    IsGuestOrReceptionistOrAdmin,
    IsReceptionistOrAdmin
)


# Allows guests and staff to view and create bookings
class BookingListCreateView(generics.ListCreateAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsGuestOrReceptionistOrAdmin]

    # Guests see their own bookings; receptionists and admins see all
    def get_queryset(self):
        user = self.request.user

        if user.role in ['admin', 'receptionist']:
            return Booking.objects.all().order_by('-created_at')

        return Booking.objects.filter(
            guest=user
        ).order_by('-created_at')


# Allows receptionists and admins to view individual booking details
class BookingDetailView(generics.RetrieveAPIView):
    serializer_class = BookingSerializer
    permission_classes = [IsAuthenticated]

    # Other roles cannot access individual booking details
    def get_queryset(self):
        user = self.request.user

        if user.role in ['admin', 'receptionist']:
            return Booking.objects.all()

        return Booking.objects.none()


# Allows receptionists and admins to check a guest in
class CheckInView(APIView):
    permission_classes = [IsReceptionistOrAdmin]

    # Makes the database operation a single transaction
    @transaction.atomic
    def post(self, request, pk):

        # Finds the booking and locks it during this operation
        booking = get_object_or_404(
            Booking.objects.select_for_update(),
            pk=pk
        )

        # A booking must be pending or reserved before check-in
        if booking.status not in ['pending', 'reserved']:
            return Response(
                {"error": "This booking cannot be checked in."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check-in is only allowed on the booked check-in date
        if booking.check_in != timezone.localdate():
            return Response(
                {"error": "Check-in is only allowed on the booking date."},
                status=status.HTTP_400_BAD_REQUEST
            )


        # Finds and locks the room before changing its status
        room = Room.objects.select_for_update().get(pk=booking.room_id)

        # A room must be available or reserved before check-in
        if room.status not in ['available', 'reserved']:
            return Response(
                {"error": "This room is not ready for check-in."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Update the booking status
        booking.status = 'checked_in'
        booking.save()

        # Mark the physical room as occupied
        room.status = 'occupied'
        room.save()

        return Response(
            {
                "message": "Guest checked in successfully.",
                "booking_id": booking.id,
                "room_number": room.room_number,
                "booking_status": booking.status,
                "room_status": room.status
            },
            status=status.HTTP_200_OK
        )


# Allows receptionists and admins to check a guest out
class CheckOutView(APIView):
    permission_classes = [IsReceptionistOrAdmin]

    # Makes checkout and task creation one database transaction
    @transaction.atomic
    def post(self, request, pk):

        # Finds the booking and locks it during checkout
        booking = get_object_or_404(
            Booking.objects.select_for_update(),
            pk=pk
        )

        # Only a checked-in guest can check out
        if booking.status != 'checked_in':
            return Response(
                {"error": "This booking is not currently checked in."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Find and lock the room
        room = Room.objects.select_for_update().get(pk=booking.room_id)

        # Mark the booking as checked out
        booking.status = 'checked_out'
        booking.save()

        # The room cannot be booked until it has been cleaned
        room.status = 'cleaning'
        room.save()

        # Automatically create one cleaning task for this booking
        # get_or_create prevents duplicate tasks for the same booking
        HousekeepingTask.objects.get_or_create(
            booking=booking,
            defaults={'room': room}
        )

        return Response(
            {
                "message": "Guest checked out successfully. Cleaning task created.",
                "booking_id": booking.id,
                "room_number": room.room_number,
                "booking_status": booking.status,
                "room_status": room.status
            },
            status=status.HTTP_200_OK
        )
