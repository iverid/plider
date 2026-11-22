from django.shortcuts import render
from django.http import HttpResponse
from django.db import transaction
from django.utils import timezone
from rest_framework import viewsets
from rest_framework.decorators import api_view
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from .models import Task, Hub
from .serializers import TaskSerializer, HubSerializer, ReorderSerializer

def index(request):
    return HttpResponse("Hello, world. You're at the plider index.")

class TaskViewSet(viewsets.ModelViewSet):
    queryset = Task.objects.all()
    serializer_class = TaskSerializer

class HubViewSet(viewsets.ModelViewSet):
    queryset = Hub.objects.all()
    serializer_class = HubSerializer


@api_view(['POST'])
def reorder(request):
    """Save a new custom order: {tasks: [{id, position, hub?}], hubs: [{id, position}]}.

    Everything is applied together or not at all: an unknown task, hub or target hub
    rolls the whole request back and answers 400."""
    ser = ReorderSerializer(data=request.data)
    ser.is_valid(raise_exception=True)
    now = timezone.now()
    with transaction.atomic():
        for h in ser.validated_data.get('hubs', []):
            if not Hub.objects.filter(pk=h['id']).update(position=h['position'], updated_at=now):
                raise ValidationError({'hubs': f"Unknown hub {h['id']}"})
        for t in ser.validated_data.get('tasks', []):
            changes = {'position': t['position'], 'updated_at': now}
            if 'hub' in t:
                if t['hub'] is not None and not Hub.objects.filter(pk=t['hub']).exists():
                    raise ValidationError({'tasks': f"Unknown hub {t['hub']}"})
                changes['hub_id'] = t['hub']
            if not Task.objects.filter(pk=t['id']).update(**changes):
                raise ValidationError({'tasks': f"Unknown task {t['id']}"})
    return Response(status=204)
