
from django.urls import path
from .views import MenuListView, FoodOrderListCreateView


# URLs for menu and food orders
urlpatterns = [
    path('menu/', MenuListView.as_view(), name='menu-list'),
    path('orders/', FoodOrderListCreateView.as_view(), name='food-order-list-create'),
]
