"""맨 위 테마 아래의 하위 테마를 묶는다."""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass


@dataclass(frozen=True)
class ThemeNode:
    id: int
    code: int
    name: str
    parent_id: int | None


@dataclass(frozen=True)
class SubThemeBranch:
    """맨 위 테마 바로 아래 단계 하나와 그 아래 테마 전부"""

    code: int
    name: str
    theme_ids: frozenset[int]


@dataclass(frozen=True)
class SubTheme:
    code: int
    name: str
    set_count: int


class ThemeTree:
    def __init__(self, nodes: Iterable[ThemeNode]) -> None:
        self._children: dict[int, list[ThemeNode]] = {}
        for node in nodes:
            if node.parent_id is not None:
                self._children.setdefault(node.parent_id, []).append(node)

    def branches_of(self, root_id: int) -> list[SubThemeBranch]:
        return [
            SubThemeBranch(code=node.code, name=node.name, theme_ids=frozenset(self._ids_under(node.id)))
            for node in self._children.get(root_id, [])
        ]

    def _ids_under(self, theme_id: int) -> list[int]:
        # 원본에서 위 테마가 돌고 도는 파일은 저장하기 전에 막는다 — source_catalog.py
        found = [theme_id]
        for current in found:
            found.extend(child.id for child in self._children.get(current, []))
        return found


def count_sub_themes(branches: Iterable[SubThemeBranch], set_counts: Mapping[int, int]) -> list[SubTheme]:
    """세트가 많은 것부터. 세트가 없는 하위 테마는 고를 수 없으니 뺀다."""
    counted = [
        SubTheme(branch.code, branch.name, sum(set_counts.get(theme_id, 0) for theme_id in branch.theme_ids))
        for branch in branches
    ]
    return sorted((sub for sub in counted if sub.set_count > 0), key=lambda sub: (-sub.set_count, sub.code))
