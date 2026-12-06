
from django.contrib import admin
from django.urls import path, include


# Main project URLs
urlpatterns = [
    path('admin/', admin.site.urls),

    # Accounts API
    path('api/accounts/', include('accounts.urls')),

    # Rooms API
    path('api/rooms/', include('rooms.urls')),

    # Bookings API
    path('api/bookings/', include('bookings.urls')),

    # Food orders API
    path('api/food/', include('food_orders.urls')),

    #payments API
    path('api/payments/', include('payments.urls')),

    #Housekeeping API
    path('api/housekeeping/', include('housekeeping.urls')),


]
