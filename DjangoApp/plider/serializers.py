from rest_framework import serializers
from .models import Task, Hub


class TaskSerializer(serializers.ModelSerializer):
    class Meta:
        model = Task
        fields = '__all__'


class HubSerializer(serializers.ModelSerializer):
    tasks = TaskSerializer(many=True, read_only=True)

    class Meta:
        model = Hub
        fields = ['hub_id', 'name', 'is_slider', 'color', 'deadline',
                  'is_completed', 'notes', 'tasks', 'created_at', 'updated_at']