from rest_framework import serializers

from .models import Payment, AdditionalCharge
from .billing import calculate_booking_bill


# PaymentSerializer handles payments made against a booking
class PaymentSerializer(serializers.ModelSerializer):

    class Meta:
        model = Payment
        fields = '__all__'

        # The backend controls payment status and payment date
        read_only_fields = ['id', 'status', 'paid_at']

    # Checks payment details before saving
    def validate(self, data):

        booking = data.get('booking')
        amount = data.get('amount')
        user = self.context['request'].user

        # Payments are only allowed for active or completed stays
        if booking.status not in ['checked_in', 'checked_out']:
            raise serializers.ValidationError(
                "Payment is only allowed for checked-in or checked-out bookings."
            )

        # Payment amount must be positive
        if amount <= 0:
            raise serializers.ValidationError(
                "Payment amount must be greater than zero."
            )

        # Guests can only pay for their own bookings
        if user.role == 'guest' and booking.guest != user:
            raise serializers.ValidationError(
                "You cannot pay for another guest's booking."
            )

        # Calculate the current bill before accepting payment
        bill = calculate_booking_bill(booking)

        # Prevent accepting more money than the remaining balance
        if amount > bill['balance']:
            raise serializers.ValidationError(
                "Payment cannot be greater than the remaining balance."
            )

        return data

    # Creates the payment and marks it as completed
    def create(self, validated_data):
        return Payment.objects.create(
            **validated_data,
            status='completed'
        )


# AdditionalChargeSerializer handles extra charges added by staff
class AdditionalChargeSerializer(serializers.ModelSerializer):

    class Meta:
        model = AdditionalCharge
        fields = '__all__'

        # The backend records who added the charge and when
        read_only_fields = ['id', 'added_by', 'created_at']

    # Checks the extra charge before saving
    def validate(self, data):

        booking = data.get('booking')
        amount = data.get('amount')

        # Extra charges are only allowed during or after an active stay
        if booking.status not in ['checked_in', 'checked_out']:
            raise serializers.ValidationError(
                "Extra charges can only be added to checked-in or checked-out bookings."
            )

        # Extra charge must be positive
        if amount <= 0:
            raise serializers.ValidationError(
                "Charge amount must be greater than zero."
            )

        return data

    # Automatically records the staff member who added the charge
    def create(self, validated_data):
        validated_data['added_by'] = self.context['request'].user

        return AdditionalCharge.objects.create(**validated_data)