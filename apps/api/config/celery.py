import os

from celery import Celery
from django.conf import settings

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")


def context_infrastructures() -> list[str]:
    """태스크는 contexts/{context}/infrastructure/tasks.py 에 둔다 — server-ddd.md"""
    return [f"{app}.infrastructure" for app in settings.INSTALLED_APPS if app.startswith("contexts.")]


app = Celery("brickbell")
app.config_from_object("django.conf:settings", namespace="CELERY")
app.autodiscover_tasks(context_infrastructures)
