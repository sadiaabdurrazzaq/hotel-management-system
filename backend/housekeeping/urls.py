
from django.urls import path
from .views import (
    HousekeepingTaskListView,
    CompleteHousekeepingTaskView
)


# URLs for housekeeping operations
urlpatterns = [
    # View the cleaning queue
    path('', HousekeepingTaskListView.as_view(), name='housekeeping-list'),

    # Mark a cleaning task as completed
    path(
        '<int:pk>/complete/',
        CompleteHousekeepingTaskView.as_view(),
        name='housekeeping-complete'
    ),
]
