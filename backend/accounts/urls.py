
from django.urls import path
from .views import (
    RegisterView,
    LoginView,
    StaffListCreateView,
    StaffDetailView
)


# URLs for registration, login and staff management
urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),

    # Admin staff management
    path('staff/', StaffListCreateView.as_view(), name='staff-list-create'),
    path('staff/<int:pk>/', StaffDetailView.as_view(), name='staff-detail'),
]
