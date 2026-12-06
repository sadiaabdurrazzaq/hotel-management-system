from django.contrib.auth.models import AbstractUser
from django.db import models

#build in django:user system (username, password, email, etc.)
class User(AbstractUser):

    ROLE_CHOICES = [
        ('guest', 'Guest'),
        ('receptionist', 'Receptionist'),
        ('housekeeping', 'Housekeeping'),
        ('admin', 'Admin'),
    ]
    #tells user role
    role = models.CharField(max_length=20, choices=ROLE_CHOICES, default='guest')

    #stores ph no
    phone = models.CharField(max_length=15, blank=True)

    def __str__(self):
        return self.username