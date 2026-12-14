# Django 는 앱 바로 아래 models 모듈만 찾는다. 실제 모델은 infrastructure 에 둔다 — server-ddd.md
from contexts.accounts.infrastructure.models import User

__all__ = ["User"]
