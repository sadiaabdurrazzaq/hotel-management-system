
from rest_framework import serializers
from typing import Any, cast
from django.contrib.auth.password_validation import validate_password
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


# RegisterSerializer handles new user registration
# ModelSerializer connects the serializer to our existing User model
class RegisterSerializer(serializers.ModelSerializer):

    # Password is only accepted during registration
    password = serializers.CharField(
        write_only=True,  # Password can be submitted but won't be returned
        validators=[validate_password]  # Checks Django's password rules
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'phone',
            'password'
        ]

    # Creates the user and securely hashes the password
    def create(self, validated_data):
        user = User.objects.create_user(**validated_data)
        return user


# Custom login serializer adds user information to the login response
class CustomTokenSerializer(TokenObtainPairSerializer):

    # Adds the user's role inside the JWT token
    @classmethod
    def get_token(cls, user):
        user = cast(User, user)
        token = super().get_token(user)
        token['role'] = user.role
        return token

    # Adds user details to the login response
    def validate(self, attrs):
        data: dict[str, Any] = dict(super().validate(attrs))

        #The cast() statements help PyCharm understand that we're working
        # with our custom User model. They do not change the actual user or data at runtime.
        user = cast(User, self.user)

        data['user'] = {
            'id': user.id,
            'username': user.username,
            'email': user.email,
            'role': user.role
        }

        return data



# StaffUserSerializer allows admins to create and manage staff accounts
class StaffUserSerializer(serializers.ModelSerializer):

    # Password is never returned in API responses
    password = serializers.CharField(
        write_only=True,
        required=False,
        validators=[validate_password]
    )

    class Meta:
        model = User
        fields = [
            'id',
            'username',
            'email',
            'first_name',
            'last_name',
            'phone',
            'role',
            'password'
        ]
        read_only_fields = ['id']

    # Prevent admins from creating another admin through this endpoint
    def validate_role(self, value):
        if value == 'admin':
            raise serializers.ValidationError(
                "Admin accounts cannot be created through this endpoint."
            )
        return value

    # Creates staff accounts with securely hashed passwords
    def create(self, validated_data):
        if not validated_data.get('password'):
            raise serializers.ValidationError(
                {"password": "Password is required."}
            )

        user = User.objects.create_user(**validated_data)
        return user

    # Updates staff details and securely changes password if provided
    def update(self, instance, validated_data):
        password = validated_data.pop('password', None)

        for field, value in validated_data.items():
            setattr(instance, field, value)

        if password:
            instance.set_password(password)

        instance.save()
        return instance
