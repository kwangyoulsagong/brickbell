"""공개 테마와 그 안의 세트를 읽을 때 오가는 값."""

from dataclasses import dataclass
from enum import Enum

ORDINARY_SUFFIX = "-1"
MAXIMUM_PAGE_SIZE = 100


class ThemeSetSort(Enum):
    NEWEST = "newest"
    OLDEST = "oldest"


class InvalidPageSizeError(ValueError):
    """한 번에 읽을 수 있는 수를 벗어났다."""


@dataclass(frozen=True)
class PublicTheme:
    id: int
    name: str
    slug: str


@dataclass(frozen=True)
class ThemeSummary:
    set_count: int
    first_year: int | None
    last_year: int | None


EMPTY_SUMMARY = ThemeSummary(set_count=0, first_year=None, last_year=None)


@dataclass(frozen=True)
class ListedSet:
    id: int
    set_number: str
    name: str
    released_year: int
    part_count: int

    @property
    def display_number(self) -> str:
        """10305-1 은 10305 로 보여준다. 0011-2 같은 번호는 다른 세트와 헷갈리지 않게 그대로 둔다."""
        return self.set_number.removesuffix(ORDINARY_SUFFIX)


@dataclass(frozen=True)
class SetPosition:
    """목록에서의 자리. 같은 해에는 부품이 많은 것부터, 부품 수도 같으면 id 가 작은 것부터 온다."""

    released_year: int
    part_count: int
    set_id: int


@dataclass(frozen=True)
class SetPageRequest:
    size: int
    sort: ThemeSetSort
    after: SetPosition | None = None

    def __post_init__(self) -> None:
        if not 1 <= self.size <= MAXIMUM_PAGE_SIZE:
            raise InvalidPageSizeError(self.size)


@dataclass(frozen=True)
class SetPage:
    sets: list[ListedSet]
    has_next: bool
