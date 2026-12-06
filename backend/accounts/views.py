
from rest_framework import generics
from rest_framework.permissions import AllowAny

from rest_framework_simplejwt.views import TokenObtainPairView

from .models import User
from .serializers import (
    RegisterSerializer,
    CustomTokenSerializer,
    StaffUserSerializer
)
from .permissions import IsAdmin


# Handles new guest registration
class RegisterView(generics.CreateAPIView):
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]


# Handles user login and returns JWT tokens
class LoginView(TokenObtainPairView):
    serializer_class = CustomTokenSerializer
    permission_classes = [AllowAny]


# Allows admins to view all staff and create staff accounts
class StaffListCreateView(generics.ListCreateAPIView):
    serializer_class = StaffUserSerializer
    permission_classes = [IsAdmin]

    # Admin can manage non-admin accounts only
    def get_queryset(self):
        return User.objects.exclude(role='admin').order_by('id')


# Allows admins to view and update individual staff accounts
class StaffDetailView(generics.RetrieveUpdateAPIView):
    serializer_class = StaffUserSerializer
    permission_classes = [IsAdmin]

    # Admin cannot edit admin accounts through this endpoint
    def get_queryset(self):
        return User.objects.exclude(role='admin')
