from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import TaskViewSet, HubViewSet, reorder

router = DefaultRouter()
router.register(r'tasks', TaskViewSet)
router.register(r'hubs', HubViewSet)

urlpatterns = [
    path('reorder/', reorder),
    path('', include(router.urls)),
]