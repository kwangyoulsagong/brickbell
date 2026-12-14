from django.contrib import admin
from django.urls import path

from config.views import graphql

urlpatterns = [
    path("admin/", admin.site.urls),
    path("graphql", graphql),
]
