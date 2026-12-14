"""저장된 것과 새로 받은 것을 비교한다."""

from collections.abc import Hashable, Mapping
from dataclasses import dataclass, replace
from datetime import date

from contexts.catalog.domain.source_catalog import CatalogSet, CatalogTheme


@dataclass(frozen=True)
class Changes[Item]:
    created: list[Item]
    updated: list[Item]


def compare[Key: Hashable, Item: (CatalogTheme, CatalogSet)](
    stored: Mapping[Key, Item], incoming: Mapping[Key, Item], today: date
) -> Changes[Item]:
    """사라진 것은 지우지 않고 사라진 날을 적는다. 관심 세트와 가격이 가리키고 있을 수 있다."""
    created = [item for key, item in incoming.items() if key not in stored]
    # 새로 받은 것은 사라진 날이 비어 있다. 돌아온 세트는 여기서 "바뀐 것"이 되어 날짜가 지워진다.
    updated = [item for key, item in incoming.items() if key in stored and stored[key] != item]
    disappeared = [
        replace(item, missing_since=today)
        for key, item in stored.items()
        if key not in incoming and item.missing_since is None
    ]
    return Changes(created=created, updated=updated + disappeared)
