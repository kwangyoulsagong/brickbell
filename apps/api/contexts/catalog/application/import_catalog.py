from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime
from enum import Enum
from zoneinfo import ZoneInfo

from django.db import transaction

from contexts.catalog.domain.changes import compare
from contexts.catalog.domain.errors import CatalogImportError
from contexts.catalog.domain.repositories import CatalogRepository, CatalogSource, ImportLog
from contexts.catalog.domain.source_catalog import SourceCatalog, ensure_not_shrunk
from contexts.catalog.domain.theme_labels import SUB_THEME_NAMES, label_themes

SEOUL = ZoneInfo("Asia/Seoul")


class ImportOutcome(Enum):
    ALREADY_TRIED = "already_tried"
    SUCCEEDED = "succeeded"
    FAILED = "failed"


@dataclass(frozen=True)
class ImportTodayCatalog:
    """하루 한 번만 원본에 요청한다 — legal.md §2. 몇 번을 불러도 되게 만들어 둔다."""

    source: CatalogSource
    repository: CatalogRepository
    log: ImportLog
    now: Callable[[], datetime]

    def run(self) -> ImportOutcome:
        started_at = self.now()
        today = started_at.astimezone(SEOUL).date()
        # 받기 전에 먼저 적는다. 중간에 꺼져도 같은 날 다시 받지 않는다.
        if not self.log.claim(today, started_at):
            return ImportOutcome.ALREADY_TRIED

        try:
            catalog = self.source.fetch()
            store_catalog(self.repository, catalog, today)
        except CatalogImportError as error:
            self.log.fail(today, self.now(), str(error))
            return ImportOutcome.FAILED
        except Exception as error:
            self.log.fail(today, self.now(), f"예상하지 못한 오류: {type(error).__name__}")
            raise

        self.log.succeed(today, self.now(), len(catalog.sets))
        return ImportOutcome.SUCCEEDED


@dataclass(frozen=True)
class ImportCatalogFiles:
    """받아 둔 파일로 다시 저장한다. 원본에 요청하지 않아 하루 한 번에 세지 않는다."""

    source: CatalogSource
    repository: CatalogRepository
    now: Callable[[], datetime]

    def run(self) -> int:
        catalog = self.source.fetch()
        store_catalog(self.repository, catalog, self.now().astimezone(SEOUL).date())
        return len(catalog.sets)


def store_catalog(repository: CatalogRepository, catalog: SourceCatalog, today: date) -> None:
    with transaction.atomic():
        # 명령으로 넣는 중에 자동 가져오기가 시작되면 옛 상태와 비교하게 된다
        repository.wait_for_turn()
        stored_sets = repository.load_sets()
        present_count = sum(stored_set.missing_since is None for stored_set in stored_sets.values())
        ensure_not_shrunk(incoming_count=len(catalog.sets), stored_count=present_count)

        # 세트가 테마를 가리키므로 테마를 먼저 저장한다
        repository.save_themes(compare(repository.load_themes(), catalog.themes, today))
        repository.save_sets(compare(stored_sets, catalog.sets, today))
        publish_new_themes(repository)


def publish_new_themes(repository: CatalogRepository) -> None:
    """주소 이름이 없으면 아무도 손대지 않은 테마다. 운영자가 숨긴 테마는 주소 이름이 남아 다시 공개되지 않는다."""
    unlabeled = repository.load_unlabeled_themes()
    if unlabeled:
        repository.publish_themes(label_themes(unlabeled, repository.load_slugs()))
    repository.name_sub_themes(SUB_THEME_NAMES)
