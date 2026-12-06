from django.contrib import admin
from django.contrib.auth.admin import UserAdmin
from .models import User


# Adds our custom role and phone fields to Django's user admin
class CustomUserAdmin(UserAdmin):

    # Adds role and phone to the user editing page
    fieldsets = UserAdmin.fieldsets + (
        ('Hotel Information', {
            'fields': ('role', 'phone')
        }),
    )

    # Adds role and phone when creating a user
    add_fieldsets = UserAdmin.add_fieldsets + (
        ('Hotel Information', {
            'fields': ('role', 'phone')
        }),
    )


# Register our custom user model with the updated admin page
admin.site.register(User, CustomUserAdmin)