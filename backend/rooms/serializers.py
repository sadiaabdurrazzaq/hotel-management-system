
from rest_framework import serializers
from .models import Room, RoomType


# Handles room type data
class RoomTypeSerializer(serializers.ModelSerializer):

    class Meta:
        model = RoomType
        fields = '__all__'


# Handles room data
class RoomSerializer(serializers.ModelSerializer):

    room_type_name = serializers.CharField(
        source='room_type.name',
        read_only=True
    )

    class Meta:
        model = Room
        fields = '__all__'

    # Receptionists can only change the room status
    def validate(self, attrs):
        request = self.context.get('request')

        if request and request.user.role == 'receptionist':

            submitted_fields = set(request.data.keys())

            if not submitted_fields.issubset({'status'}):
                raise serializers.ValidationError(
                    "Receptionists can only update room status."
                )

        return attrs
