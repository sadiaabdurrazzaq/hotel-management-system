
from rest_framework import serializers
from .models import HousekeepingTask


# HousekeepingTaskSerializer handles cleaning task information
class HousekeepingTaskSerializer(serializers.ModelSerializer):

    class Meta:
        model = HousekeepingTask
        fields = '__all__'

        # These fields are managed by the backend
        read_only_fields = [
            'id',
            'room',
            'booking',
            'status',
            'completed_at'
        ]
