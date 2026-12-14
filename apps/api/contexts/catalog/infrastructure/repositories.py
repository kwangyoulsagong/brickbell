from collections.abc import Iterable, Mapping
from datetime import date, datetime

from django.db import IntegrityError, connection, transaction
from django.db.models import Count, Max, Min, Q, QuerySet

from contexts.catalog.domain.changes import Changes
from contexts.catalog.domain.opening_themes import OPENING_THEMES
from contexts.catalog.domain.source_catalog import CatalogSet, CatalogTheme
from contexts.catalog.domain.theme_sets import (
    ListedSet,
    PublicTheme,
    SetPage,
    SetPageRequest,
    SetPosition,
    ThemeSetSort,
    ThemeSummary,
)
from contexts.catalog.infrastructure.models import DEFAULT_DISPLAY_ORDER, CatalogImport, LegoSet, Theme

INSERT_BATCH_SIZE = 1000
# UPDATE 는 행마다 CASE 가 붙어 문장이 길다. statement_timeout(5초) 안에 끝나게 작게 나눈다.
UPDATE_BATCH_SIZE = 200


class OrmCatalogRepository:
    def wait_for_turn(self) -> None:
        with connection.cursor() as cursor:
            cursor.execute("SELECT pg_advisory_xact_lock(hashtext('catalog.import'))")

    def load_themes(self) -> Mapping[int, CatalogTheme]:
        rows = Theme.objects.values_list("source_id", "source_name", "parent__source_id", "missing_since")
        return {row[0]: CatalogTheme(*row) for row in rows}

    def load_sets(self) -> Mapping[str, CatalogSet]:
        rows = LegoSet.objects.values_list(
            "set_number",
            "name",
            "released_year",
            "part_count",
            "theme__source_id",
            "root_theme__source_id",
            "missing_since",
        )
        return {row[0]: CatalogSet(*row) for row in rows}

    def save_themes(self, changes: Changes[CatalogTheme]) -> None:
        if not changes.created and not changes.updated:
            return
        Theme.objects.bulk_create([_new_theme(theme) for theme in changes.created])

        # 위 테마가 파일에서 뒤에 나올 수 있다. 다 넣은 다음 이어 준다.
        rows = {row.source_id: row for row in Theme.objects.all()}
        touched = []
        for theme in changes.created + changes.updated:
            row = rows[theme.source_id]
            row.source_name = theme.source_name
            row.parent = None if theme.parent_source_id is None else rows[theme.parent_source_id]
            row.missing_since = theme.missing_since
            touched.append(row)
        # 운영자가 정한 컬럼은 쓰지 않는다
        Theme.objects.bulk_update(touched, ["source_name", "parent", "missing_since"], batch_size=UPDATE_BATCH_SIZE)

    def save_sets(self, changes: Changes[CatalogSet]) -> None:
        theme_ids = dict(Theme.objects.values_list("source_id", "id"))
        LegoSet.objects.bulk_create(
            [_set_row(item, theme_ids) for item in changes.created], batch_size=INSERT_BATCH_SIZE
        )
        if not changes.updated:
            return

        set_ids = dict(
            LegoSet.objects.filter(set_number__in=[item.set_number for item in changes.updated]).values_list(
                "set_number", "id"
            )
        )
        LegoSet.objects.bulk_update(
            [_set_row(item, theme_ids, set_ids[item.set_number]) for item in changes.updated],
            ["name", "released_year", "part_count", "theme", "root_theme", "missing_since"],
            batch_size=UPDATE_BATCH_SIZE,
        )


def _new_theme(theme: CatalogTheme) -> Theme:
    opening = OPENING_THEMES.get(theme.source_id)
    return Theme(
        source_id=theme.source_id,
        source_name=theme.source_name,
        korean_name=opening.korean_name if opening else None,
        slug=opening.slug if opening else None,
        display_order=opening.display_order if opening else DEFAULT_DISPLAY_ORDER,
        is_public=opening is not None,
    )


def _set_row(item: CatalogSet, theme_ids: Mapping[int, int], row_id: int | None = None) -> LegoSet:
    return LegoSet(
        id=row_id,
        set_number=item.set_number,
        name=item.name,
        released_year=item.released_year,
        part_count=item.part_count,
        theme_id=theme_ids[item.theme_source_id],
        root_theme_id=theme_ids[item.root_theme_source_id],
        missing_since=item.missing_since,
    )


class OrmImportLog:
    def claim(self, run_on: date, started_at: datetime) -> bool:
        # 동시에 둘이 와도 날짜 유니크가 하나만 남긴다
        try:
            with transaction.atomic():
                CatalogImport.objects.create(run_on=run_on, started_at=started_at)
        except IntegrityError:
            return False
        return True

    def succeed(self, run_on: date, finished_at: datetime, set_count: int) -> None:
        CatalogImport.objects.filter(run_on=run_on).update(
            status=CatalogImport.Status.SUCCEEDED, finished_at=finished_at, set_count=set_count
        )

    def fail(self, run_on: date, finished_at: datetime, reason: str) -> None:
        CatalogImport.objects.filter(run_on=run_on).update(
            status=CatalogImport.Status.FAILED, finished_at=finished_at, failure_reason=reason
        )


class OrmThemeSetReader:
    def list_public_themes(self) -> list[PublicTheme]:
        return [_public_theme(row) for row in _public_themes().order_by("display_order", "id")]

    def find_public_theme(self, slug: str) -> PublicTheme | None:
        row = _public_themes().filter(slug=slug).first()
        return _public_theme(row) if row else None

    def find_public_themes(self, theme_ids: Iterable[int]) -> Mapping[int, PublicTheme]:
        return {row.id: _public_theme(row) for row in _public_themes().filter(id__in=theme_ids)}

    def summarize(self, theme_ids: Iterable[int]) -> Mapping[int, ThemeSummary]:
        rows = (
            _listed_sets()
            .filter(root_theme_id__in=theme_ids)
            .values("root_theme_id")
            .annotate(set_count=Count("id"), first_year=Min("released_year"), last_year=Max("released_year"))
        )
        return {
            row["root_theme_id"]: ThemeSummary(row["set_count"], row["first_year"], row["last_year"]) for row in rows
        }

    def read_sets(self, theme_id: int, request: SetPageRequest) -> SetPage:
        sets = _listed_sets().filter(root_theme_id=theme_id)
        is_newest_first = request.sort is ThemeSetSort.NEWEST
        if request.after:
            sets = sets.filter(_comes_after(request.after, is_newest_first))
        sets = sets.order_by("-released_year" if is_newest_first else "released_year", "-part_count", "id")

        # 하나 더 읽어서 다음이 있는지 안다. 세는 쿼리를 따로 보내지 않는다.
        rows = list(sets[: request.size + 1])
        return SetPage(sets=[_listed_set(row) for row in rows[: request.size]], has_next=len(rows) > request.size)

    def find_sets(self, set_ids: Iterable[int]) -> Mapping[int, ListedSet]:
        return {
            row.id: _listed_set(row) for row in _listed_sets().filter(id__in=set_ids, root_theme__in=_public_themes())
        }


def _public_themes() -> QuerySet[Theme]:
    return Theme.objects.filter(is_public=True, parent__isnull=True)


def _listed_sets() -> QuerySet[LegoSet]:
    """부품이 없는 생활용품과 책은 목록에 내지 않는다."""
    return LegoSet.objects.filter(part_count__gt=0)


def _comes_after(position: SetPosition, is_newest_first: bool) -> Q:
    next_years = (
        Q(released_year__lt=position.released_year) if is_newest_first else Q(released_year__gt=position.released_year)
    )
    rest_of_year = Q(released_year=position.released_year) & (
        Q(part_count__lt=position.part_count) | Q(part_count=position.part_count, id__gt=position.set_id)
    )
    return next_years | rest_of_year


def _public_theme(row: Theme) -> PublicTheme:
    # 공개 테마에는 이름과 slug 가 있다 — ck_catalog_themes_public_has_name
    return PublicTheme(id=row.id, name=row.korean_name or "", slug=row.slug or "")


def _listed_set(row: LegoSet) -> ListedSet:
    return ListedSet(
        id=row.id,
        set_number=row.set_number,
        name=row.name,
        released_year=row.released_year,
        part_count=row.part_count,
    )
