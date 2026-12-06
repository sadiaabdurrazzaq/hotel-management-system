
from rest_framework import generics
from rest_framework.permissions import IsAuthenticated

from .models import MenuItem, FoodOrder
from .serializers import MenuItemSerializer, FoodOrderSerializer


# Displays available food and drinks
class MenuListView(generics.ListAPIView):

    queryset = MenuItem.objects.filter(is_available=True)
    serializer_class = MenuItemSerializer
    permission_classes = [IsAuthenticated]


# Allows guests to create food orders
class FoodOrderListCreateView(generics.ListCreateAPIView):

    serializer_class = FoodOrderSerializer
    permission_classes = [IsAuthenticated]

    # Guests can only see their own food orders
    def get_queryset(self):
        user = self.request.user

        # Staff can view all food orders
        if user.role in ['admin', 'receptionist']:
            return FoodOrder.objects.all().order_by('-ordered_at')

        # Guests can only see their own orders
        return FoodOrder.objects.filter(
            guest=user
        ).order_by('-ordered_at')

    # Only guests can create food orders
    def perform_create(self, serializer):
        if self.request.user.role != 'guest':
            from rest_framework.exceptions import PermissionDenied

            raise PermissionDenied(
                "Only guests can place food orders."
            )

        serializer.save()
