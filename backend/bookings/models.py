from django.db import models
from django.conf import settings
from rooms.models import Room


class Booking(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('reserved', 'Reserved'),
        ('checked_in', 'Checked In'),
        ('checked_out', 'Checked Out'),
        ('cancelled', 'Cancelled'),
    ]
#Connects the booking to the guests
    guest = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings'
    )
#identifies which room booked
    room = models.ForeignKey(Room, on_delete=models.CASCADE)

#in and out date store
    check_in = models.DateField()
    check_out = models.DateField()

#no of people staying
    num_guests = models.PositiveIntegerField()

#saving price at booking
    nightly_rate = models.DecimalField(max_digits=10, decimal_places=2)

#tracks bookings lifecycle
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )
#when it was creeted stores
    created_at = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.guest.username} - Room {self.room.room_number}"