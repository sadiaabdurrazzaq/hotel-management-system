from django.db import models
from django.conf import settings
from rooms.models import Room
from bookings.models import Booking


class HousekeepingTask(models.Model):

    STATUS_CHOICES = [
        ('pending', 'Pending'),
        ('completed', 'Completed'),
    ]

    # Room that needs cleaning
    room = models.ForeignKey(Room, on_delete=models.CASCADE)

    # Booking that created this cleaning task
    booking = models.OneToOneField(
        Booking,
        on_delete=models.CASCADE,
        related_name='housekeeping_task'
    )

    # Staff member assigned to clean the room
    assigned_to = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True
    )

    # Tracks cleaning progress
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='pending'
    )

    # Stores when cleaning was completed
    completed_at = models.DateTimeField(null=True, blank=True)

    def __str__(self):
        return f"Cleaning - Room {self.room.room_number}"