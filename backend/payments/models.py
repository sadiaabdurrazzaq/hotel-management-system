from django.db import models
from django.conf import settings
from bookings.models import Booking


# Stores payments made against a booking
class Payment(models.Model):

    METHOD_CHOICES = [
        ('cash', 'Cash'),
        ('card', 'Card'),
        ('bank', 'Bank Transfer'),
    ]

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
        ('failed', 'Failed'),
    ]

    # Connects payment to a booking
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='payments'
    )

    # Amount paid by the guest
    amount = models.DecimalField(max_digits=10, decimal_places=2)

    # How the guest paid
    method = models.CharField(max_length=20, choices=METHOD_CHOICES)

    # Tracks payment status
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    # Stores payment date and time
    paid_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"Payment for Booking {self.booking.id}"


# Stores extra charges added by reception
class AdditionalCharge(models.Model):

    # Connects the extra charge to a booking
    booking = models.ForeignKey(
        Booking,
        on_delete=models.CASCADE,
        related_name='additional_charges'
    )

    # Explains what the guest is being charged for
    description = models.CharField(max_length=200)

    # Stores the amount of the extra charge
    amount = models.DecimalField(max_digits=10, decimal_places=2)

    # Records which staff member added the charge
    added_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    # Saves when the charge was added
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.description} - Booking {self.booking.id}"