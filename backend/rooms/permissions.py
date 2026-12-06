from rest_framework.permissions import BasePermission


# Controls who can view, create, update and delete rooms
class RoomPermission(BasePermission):

    def has_permission(self, request, view):

        # Anyone can view the room list and room details
        if request.method in ['GET', 'HEAD', 'OPTIONS']:
            return True

        # Only admins can create new rooms
        if request.method == 'POST':
            return (
                request.user
                and request.user.is_authenticated
                and request.user.role == 'admin'
            )

        # Receptionists and admins can update rooms
        if request.method in ['PUT', 'PATCH']:
            return (
                request.user
                and request.user.is_authenticated
                and request.user.role in ['admin', 'receptionist']
            )

        # Only admins can delete rooms
        if request.method == 'DELETE':
            return (
                request.user
                and request.user.is_authenticated
                and request.user.role == 'admin'
            )

        return False