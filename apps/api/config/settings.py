from pathlib import Path

import environ
from celery.schedules import crontab

BASE_DIR = Path(__file__).resolve().parent.parent

env = environ.Env()
env.read_env(BASE_DIR / ".env")

SECRET_KEY = env.str("DJANGO_SECRET_KEY")
DEBUG = env.bool("DJANGO_DEBUG", default=False)
ALLOWED_HOSTS = env.list("DJANGO_ALLOWED_HOSTS", default=[])

INSTALLED_APPS = [
    "django.contrib.admin",
    "django.contrib.auth",
    "django.contrib.contenttypes",
    "django.contrib.sessions",
    "django.contrib.messages",
    "django.contrib.staticfiles",
    "contexts.accounts",
    "contexts.catalog",
]

MIDDLEWARE = [
    "django.middleware.security.SecurityMiddleware",
    "django.contrib.sessions.middleware.SessionMiddleware",
    "django.middleware.common.CommonMiddleware",
    "django.middleware.csrf.CsrfViewMiddleware",
    "django.contrib.auth.middleware.AuthenticationMiddleware",
    "django.contrib.messages.middleware.MessageMiddleware",
    "django.middleware.clickjacking.XFrameOptionsMiddleware",
]

ROOT_URLCONF = "config.urls"
WSGI_APPLICATION = "config.wsgi.application"

TEMPLATES = [
    {
        "BACKEND": "django.template.backends.django.DjangoTemplates",
        "APP_DIRS": True,
        "OPTIONS": {
            "context_processors": [
                "django.template.context_processors.request",
                "django.contrib.auth.context_processors.auth",
                "django.contrib.messages.context_processors.messages",
            ],
        },
    },
]

# 요청 전체를 트랜잭션으로 묶지 않는다(ATOMIC_REQUESTS 기본값 False) — transaction.md
DATABASES = {"default": env.db_url("DATABASE_URL")}
DATABASES["default"]["CONN_MAX_AGE"] = 60
# 느린 쿼리와 방치된 트랜잭션이 DB 를 붙잡지 않게 끊는다 — server-db.md
DATABASES["default"]["OPTIONS"] = {
    "options": "-c statement_timeout=5000 -c idle_in_transaction_session_timeout=30000",
}

AUTH_USER_MODEL = "accounts.User"
AUTH_PASSWORD_VALIDATORS = [
    {"NAME": "django.contrib.auth.password_validation.MinimumLengthValidator"},
    {"NAME": "django.contrib.auth.password_validation.CommonPasswordValidator"},
]

SESSION_COOKIE_SECURE = not DEBUG
CSRF_COOKIE_SECURE = not DEBUG

LANGUAGE_CODE = "ko-kr"
TIME_ZONE = "Asia/Seoul"
USE_TZ = True
STATIC_URL = "static/"

# 워커가 죽어도 작업을 잃지 않는다. 대신 두 번 돌 수 있어 태스크는 멱등이어야 한다 — concurrency.md
CELERY_BROKER_URL = env.str("REDIS_URL")
CELERY_TASK_ACKS_LATE = True
CELERY_TASK_REJECT_ON_WORKER_LOST = True
CELERY_TASK_IGNORE_RESULT = True
CELERY_TIMEZONE = TIME_ZONE
CELERY_BEAT_SCHEDULE = {
    # 오늘 이미 시도했으면 DB 만 보고 끝난다. 맥이 잠들어 정각을 놓쳐도 다음 정각에 받는다.
    "catalog-import-today": {"task": "catalog.import_today", "schedule": crontab(minute=0)},
}

# 세트 원본. 마지막으로 받은 파일 한 벌을 폴더에 남긴다.
CATALOG_SOURCE_URL = env.str("CATALOG_SOURCE_URL", default="https://cdn.rebrickable.com/media/downloads")
CATALOG_FILES_DIR = Path(env.str("CATALOG_FILES_DIR", default=str(BASE_DIR.parent.parent / ".data/catalog")))
# 제품 사진 전체를 끄는 스위치. 삭제 요청을 받으면 false 로 하고 서버를 다시 켠다 — legal.md §3
CATALOG_SHOWS_IMAGES = env.bool("CATALOG_SHOWS_IMAGES", default=True)
