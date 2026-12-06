
from rest_framework import serializers
from django.utils import timezone
from django.contrib.auth import get_user_model

from .models import Booking
from rooms.models import Room

User = get_user_model()


# BookingSerializer handles guest and staff bookings
class BookingSerializer(serializers.ModelSerializer):

    # Allows staff to select which guest the booking belongs to
    guest = serializers.PrimaryKeyRelatedField(
        queryset=User.objects.filter(role='guest'),
        required=False
    )

    class Meta:
        model = Booking
        fields = '__all__'

        # These values are managed by the backend
        read_only_fields = [
            'id',
            'nightly_rate',
            'status',
            'created_at'
        ]

    # Checks booking dates, guest and room availability
    def validate(self, data):

        check_in = data.get('check_in')
        check_out = data.get('check_out')
        room = data.get('room')
        num_guests = data.get('num_guests')

        user = self.context['request'].user

        # Guests cannot choose another guest's account
        if user.role == 'guest' and 'guest' in data:
            raise serializers.ValidationError(
                "Guests cannot select another guest account."
            )

        # Staff must select the guest for the booking
        if user.role in ['admin', 'receptionist'] and not data.get('guest'):
            raise serializers.ValidationError(
                "Please select a guest for this booking."
            )

        # Check that check-in is not in the past
        if check_in < timezone.localdate():
            raise serializers.ValidationError(
                "Check-in date cannot be in the past."
            )

        # Check that check-out is after check-in
        if check_out <= check_in:
            raise serializers.ValidationError(
                "Check-out date must be after check-in date."
            )

        # Check room capacity
        if num_guests > room.room_type.capacity:
            raise serializers.ValidationError(
                "This room cannot accommodate that many guests."
            )

        # Rooms under cleaning or maintenance cannot be booked
        if room.status in ['cleaning', 'maintenance']:
            raise serializers.ValidationError(
                "This room is currently unavailable."
            )

        # Find bookings that overlap with the requested dates
        overlapping_bookings = Booking.objects.filter(
            room=room,
            check_in__lt=check_out,
            check_out__gt=check_in,
            status__in=['pending', 'reserved', 'checked_in']
        )

        # Prevent double bookings
        if overlapping_bookings.exists():
            raise serializers.ValidationError(
                "This room is already booked for the selected dates."
            )

        return data

    # Creates the booking and saves the room price
    def create(self, validated_data):

        user = self.context['request'].user
        room = validated_data['room']

        # Staff can book on behalf of a selected guest
        if user.role in ['admin', 'receptionist']:
            guest = validated_data.pop('guest')
        else:
            guest = user

        # Save the room price at booking time
        validated_data['nightly_rate'] = room.room_type.base_rate

        return Booking.objects.create(
            guest=guest,
            **validated_data
        )
