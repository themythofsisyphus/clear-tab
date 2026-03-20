from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import User

# This ensures passwords are encrypted when you create users in the dashboard
admin.site.register(User, UserAdmin)
