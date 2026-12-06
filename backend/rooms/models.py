from django.db import models

#Stores Standard, Deluxe, Suite, their prices and capacity.
class RoomType(models.Model):
    name = models.CharField(max_length=50)
    description = models.TextField(blank=True)
    base_rate = models.DecimalField(max_digits=10, decimal_places=2)
    capacity = models.PositiveIntegerField()

    def __str__(self):
        return self.name

#: Stores individual rooms, their floor, room type and current status.
class Room(models.Model):

    STATUS_CHOICES = [
        ('available', 'Available'),
        ('reserved', 'Reserved'),
        ('occupied', 'Occupied'),
        ('cleaning', 'Needs Cleaning'),
        ('maintenance', 'Maintenance'),
    ]

    room_number = models.CharField(max_length=10, unique=True)
    floor = models.PositiveIntegerField()
    #Connects each room to its room type.
    room_type = models.ForeignKey(RoomType, on_delete=models.CASCADE)
    status = models.CharField(
        max_length=20,
        choices=STATUS_CHOICES,
        default='available'
    )

    def __str__(self):
        return self.room_number