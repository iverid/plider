from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TaskViewSet, HubViewSet

router = DefaultRouter()
router.register(r'tasks', TaskViewSet)
router.register(r'hubs', HubViewSet)

urlpatterns = [
    path('', include(router.urls)),
]