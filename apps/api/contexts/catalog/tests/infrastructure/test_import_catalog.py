import threading
from dataclasses import replace
from datetime import UTC, date, datetime

from django.db import connection
from django.test import TestCase, TransactionTestCase

from contexts.catalog.application.import_catalog import ImportCatalogFiles, ImportOutcome, ImportTodayCatalog
from contexts.catalog.domain.errors import SourceUnavailableError
from contexts.catalog.domain.source_catalog import CatalogTheme, SourceCatalog
from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository, OrmImportLog
from contexts.catalog.tests.factories import (
    CASTLE,
    LION_KNIGHTS,
    MIDDLE_EARTH,
    THEMES,
    TRAINS,
    numbered_sets,
    source_catalog,
)

NOON = datetime(2026, 12, 14, 3, 0, tzinfo=UTC)


class FakeSource:
    def __init__(self, answer: SourceCatalog | Exception) -> None:
        self.answer = answer
        self.fetch_count = 0

    def fetch(self) -> SourceCatalog:
        self.fetch_count += 1
        if isinstance(self.answer, Exception):
            raise self.answer
        return self.answer


def import_today(source: FakeSource, now: datetime = NOON) -> ImportOutcome:
    return ImportTodayCatalog(source, OrmCatalogRepository(), OrmImportLog(), now=lambda: now).run()


class ImportTodayTest(TestCase):
    def test_받은_세트를_모두_저장하고_기록을_남긴다(self) -> None:
        outcome = import_today(FakeSource(source_catalog()))

        record = CatalogImport.objects.get()
        self.assertEqual(outcome, ImportOutcome.SUCCEEDED)
        self.assertEqual((record.run_on, record.status, record.set_count), (date(2026, 12, 14), "succeeded", 3))
        self.assertEqual(LegoSet.objects.count(), 3)

    def test_같은_날_두_번째는_받지_않는다(self) -> None:
        source = FakeSource(source_catalog())

        import_today(source)
        outcome = import_today(source)

        self.assertEqual((outcome, source.fetch_count), (ImportOutcome.ALREADY_TRIED, 1))

    def test_실패한_날에도_다시_받지_않고_이유를_남긴다(self) -> None:
        source = FakeSource(SourceUnavailableError("원본이 403 으로 답했다"))

        outcomes = [import_today(source), import_today(source)]

        self.assertEqual(outcomes, [ImportOutcome.FAILED, ImportOutcome.ALREADY_TRIED])
        self.assertEqual(source.fetch_count, 1)
        self.assertEqual(CatalogImport.objects.get().failure_reason, "원본이 403 으로 답했다")

    def test_날짜는_한국_시간으로_바뀐다(self) -> None:
        source = FakeSource(source_catalog())
        before_midnight = datetime(2026, 12, 14, 14, 59, tzinfo=UTC)
        after_midnight = datetime(2026, 12, 14, 15, 0, tzinfo=UTC)

        import_today(source, before_midnight)
        outcome = import_today(source, after_midnight)

        self.assertEqual(outcome, ImportOutcome.SUCCEEDED)
        self.assertEqual(CatalogImport.objects.filter(run_on=date(2026, 12, 15)).count(), 1)

    def test_예상하지_못한_오류도_기록하고_다시_던진다(self) -> None:
        with self.assertRaises(RuntimeError):
            import_today(FakeSource(RuntimeError("비밀 주소")))

        self.assertEqual(CatalogImport.objects.get().failure_reason, "예상하지 못한 오류: RuntimeError")

    def test_세트가_10퍼센트_넘게_줄면_아무것도_바꾸지_않는다(self) -> None:
        import_today(FakeSource(source_catalog([CASTLE], numbered_sets(20))))
        before = list(LegoSet.objects.order_by("id").values())

        outcome = import_today(
            FakeSource(source_catalog([CASTLE], numbered_sets(17))), datetime(2026, 12, 15, tzinfo=UTC)
        )

        self.assertEqual(outcome, ImportOutcome.FAILED)
        self.assertEqual(list(LegoSet.objects.order_by("id").values()), before)


class StoreCatalogTest(TestCase):
    def store(self, catalog: SourceCatalog) -> None:
        ImportCatalogFiles(FakeSource(catalog), OrmCatalogRepository(), now=lambda: NOON).run()

    def test_같은_파일을_다시_저장해도_늘지_않고_쓰지도_않는다(self) -> None:
        self.store(source_catalog())

        # 차례 기다리기, 세트 읽기, 테마 읽기, 테마 번호 읽기, 이름 없는 테마 확인 2번과 트랜잭션 앞뒤
        with self.assertNumQueries(8):
            self.store(source_catalog())

        self.assertEqual(LegoSet.objects.count(), 3)

    def test_사라진_세트는_남고_돌아오면_날짜가_지워진다(self) -> None:
        self.store(source_catalog([CASTLE], numbered_sets(20)))
        kept_id = LegoSet.objects.get(set_number="19-1").id

        self.store(source_catalog([CASTLE], numbered_sets(19)))
        self.assertEqual(LegoSet.objects.get(id=kept_id).missing_since, date(2026, 12, 14))

        self.store(source_catalog([CASTLE], numbered_sets(20)))
        self.assertIsNone(LegoSet.objects.get(id=kept_id).missing_since)

    def test_운영자가_정한_값은_다음_가져오기_뒤에도_남는다(self) -> None:
        self.store(source_catalog())
        Theme.objects.filter(source_id=186).update(
            korean_name="성", slug="castles", display_order=5, is_public=False, theme_group="kids"
        )

        self.store(source_catalog(themes=[replace(CASTLE, source_name="Castle (new)"), LION_KNIGHTS, TRAINS]))

        castle = Theme.objects.get(source_id=186)
        self.assertEqual(castle.source_name, "Castle (new)")
        self.assertEqual(
            (castle.korean_name, castle.slug, castle.display_order, castle.is_public, castle.theme_group),
            ("성", "castles", 5, False, "kids"),
        )

    def test_맨_위_테마만_이름표대로_공개한다(self) -> None:
        self.store(source_catalog())

        public = Theme.objects.filter(is_public=True).order_by("source_id")
        self.assertEqual(
            list(public.values_list("korean_name", "theme_group", "slug")),
            [("캐슬", "adventure", "castle"), ("기차", "city", "train")],
        )

    def test_원본에_새로_생긴_테마는_영어_이름으로_그_밖에에_공개한다(self) -> None:
        self.store(source_catalog())

        self.store(source_catalog([*THEMES, CatalogTheme(9001, "Pokémon & Friends", None)]))

        new_theme = Theme.objects.get(source_id=9001)
        self.assertEqual(
            (new_theme.korean_name, new_theme.theme_group, new_theme.slug, new_theme.is_public),
            (None, "other", "pokemon-friends", True),
        )

    def test_주소를_정하기_전에_운영자가_붙인_이름과_묶음은_남긴다(self) -> None:
        self.store(source_catalog())
        Theme.objects.filter(source_id=186).update(korean_name="성", slug=None, is_public=False, theme_group="kids")

        self.store(source_catalog())

        castle = Theme.objects.get(source_id=186)
        self.assertEqual((castle.korean_name, castle.theme_group, castle.slug), ("성", "kids", "castle"))

    def test_반지의_제왕과_호빗은_하위_테마여도_한글_이름을_붙인다(self) -> None:
        self.store(source_catalog([*THEMES, *MIDDLE_EARTH]))
        Theme.objects.filter(source_id=562).update(korean_name="호빗 이야기")

        self.store(source_catalog([*THEMES, *MIDDLE_EARTH]))

        names = Theme.objects.filter(source_id__in=[562, 566]).order_by("source_id")
        self.assertEqual(list(names.values_list("korean_name", flat=True)), ["호빗 이야기", "반지의 제왕"])


class ConcurrentImportTest(TransactionTestCase):
    def test_동시에_두_번_불러도_한_번만_받는다(self) -> None:
        source = FakeSource(source_catalog())
        barrier = threading.Barrier(2)
        outcomes: list[ImportOutcome] = []

        def run() -> None:
            try:
                barrier.wait(timeout=5)
                outcomes.append(import_today(source))
            finally:
                connection.close()

        threads = [threading.Thread(target=run) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        self.assertCountEqual(outcomes, [ImportOutcome.SUCCEEDED, ImportOutcome.ALREADY_TRIED])
        self.assertEqual(source.fetch_count, 1)

    def test_명령과_자동_가져오기가_겹쳐도_둘_다_성공한다(self) -> None:
        catalog = source_catalog([CASTLE], numbered_sets(200))
        barrier = threading.Barrier(2)
        errors: list[Exception] = []

        def store() -> None:
            try:
                barrier.wait(timeout=5)
                ImportCatalogFiles(FakeSource(catalog), OrmCatalogRepository(), now=lambda: NOON).run()
            except Exception as error:
                errors.append(error)
            finally:
                connection.close()

        threads = [threading.Thread(target=store) for _ in range(2)]
        for thread in threads:
            thread.start()
        for thread in threads:
            thread.join()

        self.assertEqual(errors, [])
        self.assertEqual(LegoSet.objects.count(), 200)
