from django.shortcuts import render
from django.http import HttpResponse
from rest_framework import viewsets
from .models import Task, Hub
from .serializers import TaskSerializer, HubSerializer

def index(request):
    return HttpResponse("Hello, world. You're at the plider index.")

class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer

class HubViewSet(viewsets.ModelViewSet):
    queryset = Hub.objects.all()
    serializer_class = HubSerializer