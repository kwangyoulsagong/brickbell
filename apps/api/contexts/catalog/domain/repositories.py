from collections.abc import Collection, Iterable, Mapping
from datetime import date, datetime
from typing import Protocol

from contexts.catalog.domain.changes import Changes
from contexts.catalog.domain.source_catalog import CatalogSet, CatalogTheme, SourceCatalog
from contexts.catalog.domain.theme_labels import ThemeLabel, UnlabeledTheme
from contexts.catalog.domain.theme_sets import ListedSet, PublicTheme, SetPage, SetPageRequest, ThemeSummary
from contexts.catalog.domain.theme_tree import ThemeNode


class CatalogSource(Protocol):
    def fetch(self) -> SourceCatalog:
        """파일을 받아 읽는다. 믿을 수 없으면 CatalogImportError 를 던진다."""
        ...


class CatalogRepository(Protocol):
    def wait_for_turn(self) -> None:
        """다른 가져오기가 저장하는 중이면 끝날 때까지 기다린다. 트랜잭션 안에서 부른다."""
        ...

    def load_themes(self) -> Mapping[int, CatalogTheme]: ...

    def load_sets(self) -> Mapping[str, CatalogSet]: ...

    def save_themes(self, changes: Changes[CatalogTheme]) -> None: ...

    def save_sets(self, changes: Changes[CatalogSet]) -> None: ...

    def load_unlabeled_themes(self) -> list[UnlabeledTheme]:
        """주소 이름이 없는 맨 위 테마. 저장할 때까지 운영자가 고치지 못하게 잠근다."""
        ...

    def load_slugs(self) -> set[str]: ...

    def publish_themes(self, labels: list[ThemeLabel]) -> None: ...

    def name_sub_themes(self, korean_names: Mapping[int, str]) -> None:
        """한글 이름이 없는 하위 테마에만 붙인다."""
        ...


class ImportLog(Protocol):
    def claim(self, run_on: date, started_at: datetime) -> bool:
        """오늘 시도를 차지한다. 누가 이미 시도했으면 False."""
        ...

    def succeed(self, run_on: date, finished_at: datetime, set_count: int) -> None: ...

    def fail(self, run_on: date, finished_at: datetime, reason: str) -> None: ...


class ThemeSetReader(Protocol):
    def list_public_themes(self) -> list[PublicTheme]: ...

    def find_public_theme(self, slug: str) -> PublicTheme | None: ...

    def find_public_themes(self, theme_ids: Iterable[int]) -> Mapping[int, PublicTheme]: ...

    def summarize(self, theme_ids: Iterable[int]) -> Mapping[int, ThemeSummary]: ...

    def list_theme_nodes(self) -> list[ThemeNode]: ...

    def count_sets_by_theme(self, root_theme_ids: Iterable[int]) -> Mapping[int, int]: ...

    def read_sets(
        self, theme_id: int, request: SetPageRequest, only_theme_ids: Collection[int] | None = None
    ) -> SetPage: ...

    def find_sets(self, set_ids: Iterable[int]) -> Mapping[int, ListedSet]: ...
