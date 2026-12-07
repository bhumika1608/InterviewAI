from django.urls import path

from .views import practice_health, start_mini_interview

urlpatterns = [
    path('health/', practice_health, name='practice-health'),
    path('mini-interviews/', start_mini_interview, name='practice-mini-interview'),
]
