from django.contrib import admin
from .models import Task, Hub

@admin.register(Task)
class TaskAdmin(admin.ModelAdmin):
    list_display = ['name', 'type', 'hub', 'deadline', 'is_completed', 'created_at']
    list_filter = ['type', 'is_completed', 'hub']
    search_fields = ['name', 'notes']

@admin.register(Hub)
class HubAdmin(admin.ModelAdmin):
    list_display = ['name', 'color', 'is_slider', 'is_completed', 'deadline', 'created_at']
    list_filter = ['is_completed']
    search_fields = ['name', 'notes']