
from rest_framework.permissions import BasePermission


# Checks whether the logged-in user is an admin
class IsAdmin(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'admin'
        )


# Checks whether the user is a receptionist
class IsReceptionist(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'receptionist'
        )


# Checks whether the user belongs to housekeeping
class IsHousekeeping(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'housekeeping'
        )


# Allows receptionists and admins
class IsReceptionistOrAdmin(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ['receptionist', 'admin']
        )


# Allows everyone to view rooms but only staff to change them
class IsAdminOrReceptionistOrReadOnly(BasePermission):

    def has_permission(self, request, view):

        # Anyone can use GET, HEAD and OPTIONS requests
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        # Only admins and receptionists can make changes
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ['admin', 'receptionist']
        )


# Allows everyone to view data but only admins to change it
class IsAdminOrReadOnly(BasePermission):

    def has_permission(self, request, view):

        # Anyone can view room types
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        # Only admins can add, update or delete room types
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role == 'admin'
        )


# Allows guests, receptionists and admins to access booking operations
class IsGuestOrReceptionistOrAdmin(BasePermission):

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and request.user.role in ['guest', 'receptionist', 'admin']
        )
