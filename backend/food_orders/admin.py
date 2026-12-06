from django.contrib import admin
from .models import MenuItem, FoodOrder

# Register menu items and food orders
admin.site.register(MenuItem)
admin.site.register(FoodOrder)