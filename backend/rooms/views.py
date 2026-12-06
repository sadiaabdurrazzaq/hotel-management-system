
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.utils.dateparse import parse_date
from django.utils import timezone

from .models import Room, RoomType
from .serializers import RoomSerializer, RoomTypeSerializer
from .permissions import RoomPermission
from bookings.models import Booking

from accounts.permissions import IsAdminOrReadOnly


# Displays rooms and allows admins to create them
class RoomListCreateView(generics.ListCreateAPIView):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [RoomPermission]


# Allows staff to view, update and delete individual rooms
class RoomDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = Room.objects.all()
    serializer_class = RoomSerializer
    permission_classes = [RoomPermission]


# Displays room types and allows admins to manage them
class RoomTypeListCreateView(generics.ListCreateAPIView):
    queryset = RoomType.objects.all()
    serializer_class = RoomTypeSerializer
    permission_classes = [IsAdminOrReadOnly]


# Allows admins to update and delete room types
class RoomTypeDetailView(generics.RetrieveUpdateDestroyAPIView):
    queryset = RoomType.objects.all()
    serializer_class = RoomTypeSerializer
    permission_classes = [IsAdminOrReadOnly]


# Finds rooms available for the selected dates and guest count
class RoomAvailabilityView(APIView):

    # Guests can search for rooms without logging in
    def get(self, request):

        # Read the search details from the URL
        check_in = parse_date(request.query_params.get('check_in', ''))
        check_out = parse_date(request.query_params.get('check_out', ''))
        num_guests = request.query_params.get('num_guests')

        # Check that all required details were provided
        if not check_in or not check_out or not num_guests:
            return Response(
                {"error": "Please provide check_in, check_out and num_guests."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check that the number of guests is a valid positive number
        try:
            num_guests = int(num_guests)
            if num_guests < 1:
                raise ValueError
        except ValueError:
            return Response(
                {"error": "Number of guests must be a positive whole number."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check that check-in is not in the past
        if check_in < timezone.localdate():
            return Response(
                {"error": "Check-in date cannot be in the past."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Check that check-out is after check-in
        if check_out <= check_in:
            return Response(
                {"error": "Check-out date must be after check-in date."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Find bookings that overlap with the selected dates
        overlapping_bookings = Booking.objects.filter(
            check_in__lt=check_out,
            check_out__gt=check_in,
            status__in=['pending', 'reserved', 'checked_in']
        )

        # Get the room IDs that are already booked
        booked_room_ids = overlapping_bookings.values_list(
            'room_id',
            flat=True
        )

        # Find rooms with enough capacity that are not already booked
        available_rooms = Room.objects.filter(
            room_type__capacity__gte=num_guests
        ).exclude(
            id__in=booked_room_ids
        ).exclude(
            status__in=['cleaning', 'maintenance']
        ).order_by('room_number')

        # Convert the available rooms into JSON
        serializer = RoomSerializer(available_rooms, many=True)

        return Response(
            serializer.data,
            status=status.HTTP_200_OK
        )
