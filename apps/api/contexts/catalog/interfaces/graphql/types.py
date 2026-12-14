from __future__ import annotations

import base64
import binascii
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from typing import Annotated, Any

import strawberry
from graphql import GraphQLError
from strawberry import relay

from contexts.catalog import container
from contexts.catalog.application import browse_themes as browse

DEFAULT_PAGE_SIZE = 24
MAXIMUM_BIGINT = 2**63 - 1

ThemeSetSort = strawberry.enum(browse.ThemeSetSort, name="ThemeSetSort")
ThemeGroup = strawberry.enum(browse.ThemeGroup, name="ThemeGroup")


@strawberry.type(description="세트 하나")
class LegoSet(relay.Node):
    id: relay.NodeID[int]
    set_number: str = strawberry.field(description='화면에 보이는 번호. "10305"')
    name: str = strawberry.field(description="원본 영어 이름")
    released_year: int = strawberry.field(description="나온 해")
    part_count: int = strawberry.field(description="부품 수")

    @classmethod
    def resolve_nodes(cls, *, info: strawberry.Info, node_ids: Iterable[str], required: bool = False) -> Iterable[Any]:
        ids = [parse_node_id(node_id) for node_id in node_ids]
        found = container.browse_themes().find_sets(set_id for set_id in ids if set_id is not None)
        sets = {set_id: to_lego_set(listed_set) for set_id, listed_set in found.items()}
        return [sets.get(set_id) if set_id is not None else None for set_id in ids]


@dataclass
class ThemeSummaries:
    """같은 요청에서 나온 테마들의 개수를 한 번에 센다. 동기 resolver 라 DataLoader 대신 쓴다."""

    theme_ids: list[int]
    _loaded: Mapping[int, browse.ThemeSummary] | None = None

    def of(self, theme_id: int) -> browse.ThemeSummary:
        if self._loaded is None:
            self._loaded = container.browse_themes().summarize(self.theme_ids)
        return self._loaded[theme_id]


@dataclass
class SubThemeLists:
    """같은 요청에서 나온 테마들의 하위 테마를 한 번에 읽는다."""

    theme_ids: list[int]
    _loaded: Mapping[int, list[browse.SubTheme]] | None = field(default=None, init=False)

    def of(self, theme_id: int) -> list[browse.SubTheme]:
        if self._loaded is None:
            self._loaded = container.browse_themes().list_sub_themes(self.theme_ids)
        return self._loaded[theme_id]


@strawberry.type(description="맨 위 테마 바로 아래 단계. 그 아래 단계의 세트까지 더한다")
class SubTheme:
    code: int = strawberry.field(description="원본 번호. 주소에 쓴다")
    name: str = strawberry.field(description="한글 이름. 없으면 원본 영어 이름")
    set_count: int = strawberry.field(description="세트 수")


@strawberry.type(description="공개한 맨 위 테마")
class Theme(relay.Node):
    id: relay.NodeID[int]
    name: str = strawberry.field(description="한글 이름. 없으면 원본 영어 이름")
    source_name: str = strawberry.field(description="원본 영어 이름")
    slug: str = strawberry.field(description="주소에 쓰는 이름")
    group: Annotated[browse.ThemeGroup, ThemeGroup] = strawberry.field(description="첫 화면의 묶음")
    summaries: strawberry.Private[ThemeSummaries]
    sub_theme_lists: strawberry.Private[SubThemeLists]

    @strawberry.field(description="하위 테마까지 더한 세트 수")
    def set_count(self) -> int:
        return self.summaries.of(self.id).set_count

    @strawberry.field(description="가장 오래된 세트가 나온 해. 세트가 없으면 null")
    def first_year(self) -> int | None:
        return self.summaries.of(self.id).first_year

    @strawberry.field(description="가장 최근 세트가 나온 해. 세트가 없으면 null")
    def last_year(self) -> int | None:
        return self.summaries.of(self.id).last_year

    @strawberry.field(description="세트가 있는 하위 테마. 세트가 많은 순서")
    def sub_themes(self) -> list[SubTheme]:
        return [
            SubTheme(code=sub_theme.code, name=sub_theme.name, set_count=sub_theme.set_count)
            for sub_theme in self.sub_theme_lists.of(self.id)
        ]

    @strawberry.field(description="이 테마와 하위 테마의 세트. subTheme 을 주면 그 하위 테마만")
    def sets(
        self,
        first: int = DEFAULT_PAGE_SIZE,
        after: str | None = None,
        sort: Annotated[browse.ThemeSetSort, ThemeSetSort] = browse.ThemeSetSort.NEWEST,
        sub_theme: int | None = None,
    ) -> relay.Connection[LegoSet]:
        position = None if after is None else decode_cursor(after)
        try:
            request = browse.SetPageRequest(size=first, sort=sort, after=position)
        except browse.InvalidPageSizeError as error:
            raise GraphQLError("한 번에 100개까지 볼 수 있어요", extensions={"code": "INVALID_PAGE_SIZE"}) from error
        themes = container.browse_themes()
        if sub_theme is None:
            page = themes.read_sets(self.id, request)
        else:
            page = themes.read_sub_theme_sets(self.id, sub_theme, request)
        return to_connection(page, has_previous=after is not None)

    @classmethod
    def resolve_nodes(cls, *, info: strawberry.Info, node_ids: Iterable[str], required: bool = False) -> Iterable[Any]:
        ids = [parse_node_id(node_id) for node_id in node_ids]
        found = container.browse_themes().find_themes(theme_id for theme_id in ids if theme_id is not None)
        themes = {theme.id: theme for theme in to_themes(found.values())}
        return [themes.get(theme_id) if theme_id is not None else None for theme_id in ids]


def to_themes(
    themes: Iterable[browse.PublicTheme], counted: Mapping[int, browse.ThemeSummary] | None = None
) -> list[Theme]:
    listed = list(themes)
    theme_ids = [theme.id for theme in listed]
    summaries = ThemeSummaries(theme_ids, counted)
    sub_theme_lists = SubThemeLists(theme_ids)
    return [
        Theme(
            id=theme.id,
            name=theme.name,
            source_name=theme.source_name,
            slug=theme.slug,
            group=theme.group,
            summaries=summaries,
            sub_theme_lists=sub_theme_lists,
        )
        for theme in listed
    ]


def to_lego_set(listed_set: browse.ListedSet) -> LegoSet:
    return LegoSet(
        id=listed_set.id,
        set_number=listed_set.display_number,
        name=listed_set.name,
        released_year=listed_set.released_year,
        part_count=listed_set.part_count,
    )


def to_connection(page: browse.SetPage, has_previous: bool) -> relay.Connection[LegoSet]:
    edges = [relay.Edge(cursor=encode_cursor(item), node=to_lego_set(item)) for item in page.sets]
    return relay.Connection(
        edges=edges,
        page_info=relay.PageInfo(
            has_next_page=page.has_next,
            has_previous_page=has_previous,
            start_cursor=edges[0].cursor if edges else None,
            end_cursor=edges[-1].cursor if edges else None,
        ),
    )


def encode_cursor(listed_set: browse.ListedSet) -> str:
    return base64.urlsafe_b64encode(
        f"{listed_set.released_year}:{listed_set.part_count}:{listed_set.id}".encode()
    ).decode()


def decode_cursor(cursor: str) -> browse.SetPosition:
    try:
        text = base64.b64decode(cursor, altchars=b"-_", validate=True).decode("ascii")
        year, part_count, set_id = (parse_int(value) for value in text.split(":"))
        return browse.SetPosition(released_year=year, part_count=part_count, set_id=set_id)
    except (binascii.Error, ValueError) as error:
        raise GraphQLError(
            "목록을 이어서 불러오지 못했어요. 처음부터 다시 봐 주세요", extensions={"code": "INVALID_CURSOR"}
        ) from error


def parse_int(value: str) -> int:
    """DB 가 담을 수 있는 양의 정수만 받는다. 넘치면 조회하다 서버 에러가 난다."""
    if not (value.isascii() and value.isdigit()) or int(value) > MAXIMUM_BIGINT:
        raise ValueError(value)
    return int(value)


def parse_node_id(node_id: str) -> int | None:
    try:
        return parse_int(node_id)
    except ValueError:
        return None
