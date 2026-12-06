from django.contrib import admin
from .models import Payment, AdditionalCharge

# Register payments and additional charges
admin.site.register(Payment)
admin.site.register(AdditionalCharge)