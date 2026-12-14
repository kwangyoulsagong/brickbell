from collections.abc import Collection, Iterable, Mapping
from datetime import date, datetime

from django.db import IntegrityError, connection, transaction
from django.db.models import Case, Count, Max, Min, Q, QuerySet, Value, When

from contexts.catalog.domain.changes import Changes
from contexts.catalog.domain.source_catalog import CatalogSet, CatalogTheme
from contexts.catalog.domain.theme_labels import ThemeGroup, ThemeLabel, UnlabeledTheme
from contexts.catalog.domain.theme_sets import (
    ListedSet,
    PublicTheme,
    SetPage,
    SetPageRequest,
    SetPosition,
    ThemeSetSort,
    ThemeSummary,
)
from contexts.catalog.domain.theme_tree import ThemeNode
from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme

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
        Theme.objects.bulk_create(
            [Theme(source_id=theme.source_id, source_name=theme.source_name) for theme in changes.created]
        )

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

    def load_unlabeled_themes(self) -> list[UnlabeledTheme]:
        rows = Theme.objects.select_for_update().filter(parent__isnull=True, slug__isnull=True).order_by("source_id")
        return [
            UnlabeledTheme(row.source_id, row.source_name, row.korean_name, ThemeGroup(row.theme_group)) for row in rows
        ]

    def load_slugs(self) -> set[str]:
        return {slug for slug in Theme.objects.values_list("slug", flat=True) if slug}

    def publish_themes(self, labels: list[ThemeLabel]) -> None:
        rows = {row.source_id: row for row in Theme.objects.filter(source_id__in=[label.source_id for label in labels])}
        for label in labels:
            row = rows[label.source_id]
            row.korean_name = label.korean_name
            row.theme_group = label.group.value
            row.slug = label.slug
            row.is_public = True
        Theme.objects.bulk_update(
            rows.values(), ["korean_name", "theme_group", "slug", "is_public"], batch_size=UPDATE_BATCH_SIZE
        )

    def name_sub_themes(self, korean_names: Mapping[int, str]) -> None:
        names = [When(source_id=source_id, then=Value(name)) for source_id, name in korean_names.items()]
        Theme.objects.filter(source_id__in=korean_names, korean_name__isnull=True).update(korean_name=Case(*names))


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
        return [_public_theme(row) for row in _public_themes()]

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

    def list_theme_nodes(self) -> list[ThemeNode]:
        rows = Theme.objects.values_list("id", "source_id", "korean_name", "source_name", "parent_id")
        return [
            ThemeNode(id=row_id, code=source_id, name=korean_name or source_name, parent_id=parent_id)
            for row_id, source_id, korean_name, source_name, parent_id in rows
        ]

    def count_sets_by_theme(self, root_theme_ids: Iterable[int]) -> Mapping[int, int]:
        counts = _listed_sets().filter(root_theme_id__in=root_theme_ids).values("theme_id")
        return dict(counts.annotate(set_count=Count("id")).values_list("theme_id", "set_count"))

    def read_sets(
        self, theme_id: int, request: SetPageRequest, only_theme_ids: Collection[int] | None = None
    ) -> SetPage:
        sets = _listed_sets().filter(root_theme_id=theme_id)
        if only_theme_ids is not None:
            sets = sets.filter(theme_id__in=only_theme_ids)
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
    return PublicTheme(
        id=row.id,
        name=row.korean_name or row.source_name,
        source_name=row.source_name,
        slug=row.slug or "",  # 공개 테마에는 slug 가 있다 — ck_catalog_themes_public_has_slug
        group=ThemeGroup(row.theme_group),
        display_order=row.display_order,
    )


def _listed_set(row: LegoSet) -> ListedSet:
    return ListedSet(
        id=row.id,
        set_number=row.set_number,
        name=row.name,
        released_year=row.released_year,
        part_count=row.part_count,
    )
