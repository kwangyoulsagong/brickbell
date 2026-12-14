from typing import Any

from celery import shared_task
from celery.signals import worker_ready

from contexts.catalog import container

SOFT_TIME_LIMIT_SECONDS = 300


# 실패해도 다시 시도하지 않는다. 원본에는 하루 한 번만 요청한다 — legal.md §2
@shared_task(name="catalog.import_today", soft_time_limit=SOFT_TIME_LIMIT_SECONDS)
def import_today() -> str:
    return container.import_today_catalog().run().value


@worker_ready.connect
def import_when_worker_starts(**_signal: Any) -> None:  # noqa: ANN401
    """켰을 때 그날 아직 안 받았으면 바로 받는다. 정각 예약만 있으면 최대 한 시간을 기다린다."""
    import_today.delay()
