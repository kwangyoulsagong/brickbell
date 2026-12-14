from collections.abc import Iterable, Mapping
from dataclasses import dataclass

from contexts.catalog.domain.repositories import ThemeSetReader
from contexts.catalog.domain.theme_sets import (
    EMPTY_SUMMARY,
    InvalidPageSizeError,
    ListedSet,
    PublicTheme,
    SetPage,
    SetPageRequest,
    SetPosition,
    ThemeSetSort,
    ThemeSummary,
)

__all__ = [
    "BrowseThemes",
    "InvalidPageSizeError",
    "ListedSet",
    "PublicTheme",
    "SetPage",
    "SetPageRequest",
    "SetPosition",
    "ThemeSetSort",
    "ThemeSummary",
]


@dataclass(frozen=True)
class BrowseThemes:
    """누구나 읽는 테마별 목록. 공개하지 않은 테마는 없는 테마와 똑같이 답한다."""

    reader: ThemeSetReader

    def list_themes(self) -> list[PublicTheme]:
        return self.reader.list_public_themes()

    def find_theme(self, slug: str) -> PublicTheme | None:
        # PostgreSQL 은 NUL 문자가 든 글자를 받지 않는다. 그런 주소는 없는 테마다.
        return None if "\x00" in slug else self.reader.find_public_theme(slug)

    def find_themes(self, theme_ids: Iterable[int]) -> Mapping[int, PublicTheme]:
        return self.reader.find_public_themes(theme_ids)

    def summarize(self, theme_ids: Iterable[int]) -> Mapping[int, ThemeSummary]:
        wanted = list(theme_ids)
        summaries = self.reader.summarize(wanted)
        return {theme_id: summaries.get(theme_id, EMPTY_SUMMARY) for theme_id in wanted}

    def read_sets(self, theme_id: int, request: SetPageRequest) -> SetPage:
        return self.reader.read_sets(theme_id, request)

    def find_sets(self, set_ids: Iterable[int]) -> Mapping[int, ListedSet]:
        return self.reader.find_sets(set_ids)
