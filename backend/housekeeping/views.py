
from rest_framework import generics, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.shortcuts import get_object_or_404
from django.db import transaction
from django.utils import timezone
from django.db.models import Q

from .models import HousekeepingTask
from .serializers import HousekeepingTaskSerializer
from rooms.models import Room
from accounts.permissions import IsHousekeeping


# Displays cleaning tasks assigned to staff or waiting in the queue
class HousekeepingTaskListView(generics.ListAPIView):
    serializer_class = HousekeepingTaskSerializer
    permission_classes = [IsHousekeeping]

    # Show unassigned tasks and tasks assigned to the logged-in employee
    def get_queryset(self):
        return HousekeepingTask.objects.filter(
            Q(assigned_to__isnull=True) |
            Q(assigned_to=self.request.user),
            status='pending'
        ).order_by('-id')


# Allows housekeeping staff to complete a cleaning task
class CompleteHousekeepingTaskView(APIView):
    permission_classes = [IsHousekeeping]

    # Makes task completion and room status update one transaction
    @transaction.atomic
    def post(self, request, pk):

        # Find a task that is unassigned or assigned to this employee
        task = get_object_or_404(
            HousekeepingTask.objects.select_for_update().filter(
                Q(assigned_to__isnull=True) |
                Q(assigned_to=request.user)
            ),
            pk=pk
        )

        # Prevent completing the same task twice
        if task.status == 'completed':
            return Response(
                {"error": "This cleaning task is already completed."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Find and lock the room connected to this cleaning task
        room = Room.objects.select_for_update().get(pk=task.room_id)

        # Mark the cleaning task as completed
        task.status = 'completed'
        task.completed_at = timezone.now()

        # Assign an unassigned task to the employee who completed it
        task.assigned_to = request.user
        task.save()

        # The room is available again after cleaning
        room.status = 'available'
        room.save()

        return Response(
            {
                "message": "Cleaning task completed successfully.",
                "room_number": room.room_number,
                "task_status": task.status,
                "room_status": room.status
            },
            status=status.HTTP_200_OK
        )
