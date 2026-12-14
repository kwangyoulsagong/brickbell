# Django 는 앱 바로 아래 admin 모듈만 찾는다. 실제 화면은 interfaces 에 둔다 — server-ddd.md
from contexts.catalog.interfaces import admin

__all__ = ["admin"]
