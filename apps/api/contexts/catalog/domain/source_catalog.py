"""원본에서 받은 테마와 세트. 저장해도 되는 데이터인지 여기서 판단한다."""

from collections.abc import Mapping
from dataclasses import dataclass
from datetime import date

from contexts.catalog.domain.errors import InvalidSourceError

MINIMUM_KEPT_PERCENT = 90
# 웹이 이 주소의 파일을 대신 받아 줄인다. 다른 곳의 주소는 받지 않는다.
IMAGE_ADDRESS_PREFIX = "https://cdn.rebrickable.com/media/sets/"


@dataclass(frozen=True)
class CatalogTheme:
    source_id: int
    source_name: str
    parent_source_id: int | None
    missing_since: date | None = None


@dataclass(frozen=True)
class SourceSet:
    set_number: str
    name: str
    released_year: int
    part_count: int
    theme_source_id: int
    image_url: str | None = None


@dataclass(frozen=True)
class CatalogSet:
    set_number: str
    name: str
    released_year: int
    part_count: int
    theme_source_id: int
    root_theme_source_id: int
    missing_since: date | None = None
    image_url: str | None = None


@dataclass(frozen=True)
class SourceCatalog:
    themes: Mapping[int, CatalogTheme]
    sets: Mapping[str, CatalogSet]


def build_source_catalog(themes: list[CatalogTheme], sets: list[SourceSet]) -> SourceCatalog:
    theme_by_id = {theme.source_id: theme for theme in themes}
    if len(theme_by_id) != len(themes):
        raise InvalidSourceError("테마 번호가 겹친다")
    if not sets:
        raise InvalidSourceError("세트가 하나도 없다")

    root_ids = {source_id: _find_root(source_id, theme_by_id) for source_id in theme_by_id}
    set_by_number: dict[str, CatalogSet] = {}
    for source_set in sets:
        if source_set.theme_source_id not in root_ids:
            raise InvalidSourceError(f"세트 {source_set.set_number} 의 테마 {source_set.theme_source_id} 가 없다")
        if source_set.set_number in set_by_number:
            raise InvalidSourceError(f"세트 번호 {source_set.set_number} 가 겹친다")
        set_by_number[source_set.set_number] = CatalogSet(
            set_number=source_set.set_number,
            name=source_set.name,
            released_year=source_set.released_year,
            part_count=source_set.part_count,
            theme_source_id=source_set.theme_source_id,
            root_theme_source_id=root_ids[source_set.theme_source_id],
            image_url=_trusted_image_url(source_set.image_url),
        )
    return SourceCatalog(themes=theme_by_id, sets=set_by_number)


def ensure_not_shrunk(incoming_count: int, stored_count: int) -> None:
    """파일이 중간에 잘리면 세트가 한꺼번에 사라진 것처럼 보인다. 저장하기 전에 막는다."""
    if incoming_count * 100 < stored_count * MINIMUM_KEPT_PERCENT:
        raise InvalidSourceError(f"세트가 너무 많이 줄었다: {stored_count}개 → {incoming_count}개")


def _trusted_image_url(url: str | None) -> str | None:
    # 사진 하나 때문에 세트 전체를 못 받으면 안 된다. 틀린 주소는 사진이 없는 것으로 둔다.
    return url if url and url.startswith(IMAGE_ADDRESS_PREFIX) else None


def _find_root(source_id: int, theme_by_id: Mapping[int, CatalogTheme]) -> int:
    visited = {source_id}
    current = theme_by_id[source_id]
    while current.parent_source_id is not None:
        parent_id = current.parent_source_id
        if parent_id not in theme_by_id:
            raise InvalidSourceError(f"테마 {current.source_id} 의 위 테마 {parent_id} 가 없다")
        if parent_id in visited:
            raise InvalidSourceError(f"테마 {source_id} 의 위 테마가 돌고 돈다")
        visited.add(parent_id)
        current = theme_by_id[parent_id]
    return current.source_id
