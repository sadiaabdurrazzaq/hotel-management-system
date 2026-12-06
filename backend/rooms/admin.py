from django.contrib import admin
from .models import Room, RoomType

# Register rooms and room types
admin.site.register(Room)
admin.site.register(RoomType)