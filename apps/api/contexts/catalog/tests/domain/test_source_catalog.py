from unittest import TestCase

from contexts.catalog.domain.errors import InvalidSourceError
from contexts.catalog.domain.source_catalog import CatalogTheme, SourceSet, ensure_not_shrunk
from contexts.catalog.tests.factories import CASTLE, FORTRESS, LION_KNIGHTS, source_catalog


class SourceCatalogTest(TestCase):
    def test_하위_테마의_세트는_맨_위_테마를_안다(self) -> None:
        catalog = source_catalog()

        self.assertEqual(catalog.sets["6074-1"].theme_source_id, 187)
        self.assertEqual(catalog.sets["6074-1"].root_theme_source_id, 186)

    def test_세트가_하나도_없으면_믿지_않는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "하나도 없다"):
            source_catalog(sets=[])

    def test_세트의_테마가_없으면_믿지_않는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "테마 999 가 없다"):
            source_catalog(sets=[SourceSet("1-1", "Gears", 1965, 43, 999)])

    def test_세트_번호가_겹치면_믿지_않는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "6074-1 가 겹친다"):
            source_catalog(sets=[FORTRESS, FORTRESS])

    def test_위_테마가_없으면_믿지_않는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "위 테마 186 가 없다"):
            source_catalog(themes=[LION_KNIGHTS], sets=[FORTRESS])

    def test_위_테마가_돌고_돌면_믿지_않는다(self) -> None:
        looping = [CatalogTheme(186, "Castle", 187), LION_KNIGHTS]

        with self.assertRaisesRegex(InvalidSourceError, "돌고 돈다"):
            source_catalog(themes=looping)

    def test_테마_번호가_겹치면_믿지_않는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "테마 번호가 겹친다"):
            source_catalog(themes=[CASTLE, CASTLE], sets=[SourceSet("1-1", "Gears", 1965, 43, 186)])


class ShrunkTest(TestCase):
    def test_10퍼센트까지_줄어든_것은_받는다(self) -> None:
        ensure_not_shrunk(incoming_count=90, stored_count=100)

    def test_10퍼센트_넘게_줄면_막는다(self) -> None:
        with self.assertRaisesRegex(InvalidSourceError, "100개 → 89개"):
            ensure_not_shrunk(incoming_count=89, stored_count=100)

    def test_첫날은_비교하지_않는다(self) -> None:
        ensure_not_shrunk(incoming_count=1, stored_count=0)
