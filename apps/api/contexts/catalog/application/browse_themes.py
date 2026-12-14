from collections.abc import Iterable, Mapping
from dataclasses import dataclass, replace

from contexts.catalog.domain.repositories import ThemeSetReader
from contexts.catalog.domain.theme_labels import ThemeGroup
from contexts.catalog.domain.theme_sets import (
    EMPTY_SUMMARY,
    InvalidPageSizeError,
    ListedSet,
    PublicTheme,
    SetPage,
    SetPageRequest,
    SetPosition,
    ThemeDirectory,
    ThemeSetSort,
    ThemeSummary,
    arrange_themes,
)
from contexts.catalog.domain.theme_tree import SubTheme, ThemeTree, count_sub_themes

__all__ = [
    "BrowseThemes",
    "InvalidPageSizeError",
    "ListedSet",
    "PublicTheme",
    "SetPage",
    "SetPageRequest",
    "SetPosition",
    "SubTheme",
    "ThemeDirectory",
    "ThemeGroup",
    "ThemeSetSort",
    "ThemeSummary",
]


@dataclass(frozen=True)
class BrowseThemes:
    """누구나 읽는 테마별 목록. 공개하지 않은 테마는 없는 테마와 똑같이 답한다."""

    reader: ThemeSetReader
    # 끄면 모든 세트를 사진이 없는 것으로 답한다 — legal.md §3
    shows_images: bool = True

    def list_themes(self) -> ThemeDirectory:
        themes = self.reader.list_public_themes()
        return arrange_themes(themes, self.reader.summarize([theme.id for theme in themes]))

    def find_theme(self, slug: str) -> PublicTheme | None:
        # PostgreSQL 은 NUL 문자가 든 글자를 받지 않는다. 그런 주소는 없는 테마다.
        return None if "\x00" in slug else self.reader.find_public_theme(slug)

    def find_themes(self, theme_ids: Iterable[int]) -> Mapping[int, PublicTheme]:
        return self.reader.find_public_themes(theme_ids)

    def summarize(self, theme_ids: Iterable[int]) -> Mapping[int, ThemeSummary]:
        wanted = list(theme_ids)
        summaries = self.reader.summarize(wanted)
        return {theme_id: summaries.get(theme_id, EMPTY_SUMMARY) for theme_id in wanted}

    def list_sub_themes(self, theme_ids: Iterable[int]) -> Mapping[int, list[SubTheme]]:
        wanted = list(theme_ids)
        tree = ThemeTree(self.reader.list_theme_nodes())
        set_counts = self.reader.count_sets_by_theme(wanted)
        return {theme_id: count_sub_themes(tree.branches_of(theme_id), set_counts) for theme_id in wanted}

    def read_sets(self, theme_id: int, request: SetPageRequest) -> SetPage:
        return self._apply_image_switch(self.reader.read_sets(theme_id, request))

    def read_sub_theme_sets(self, theme_id: int, sub_theme_code: int, request: SetPageRequest) -> SetPage:
        """그 테마의 하위가 아닌 번호면 빈 목록이다."""
        for branch in ThemeTree(self.reader.list_theme_nodes()).branches_of(theme_id):
            if branch.code == sub_theme_code:
                page = self.reader.read_sets(theme_id, request, only_theme_ids=branch.theme_ids)
                return self._apply_image_switch(page)
        return SetPage(sets=[], has_next=False)

    def find_sets(self, set_ids: Iterable[int]) -> Mapping[int, ListedSet]:
        found = self.reader.find_sets(set_ids)
        return found if self.shows_images else {key: item.without_image() for key, item in found.items()}

    def _apply_image_switch(self, page: SetPage) -> SetPage:
        return page if self.shows_images else replace(page, sets=[item.without_image() for item in page.sets])
