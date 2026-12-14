from datetime import UTC, datetime

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from contexts.catalog.application.import_catalog import store_catalog
from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository
from contexts.catalog.tests.factories import source_catalog

THEME_FORM = {"korean_name": "기차", "theme_group": "city", "slug": "trains", "display_order": 5}


class ThemeAdminTest(TestCase):
    def setUp(self) -> None:
        store_catalog(OrmCatalogRepository(), source_catalog(), datetime(2026, 12, 14, tzinfo=UTC).date())
        self.client.force_login(get_user_model().objects.create_superuser("operator"))
        self.trains = Theme.objects.get(source_id=233)
        self.url = reverse("admin:catalog_theme_change", args=[self.trains.id])

    def test_이름과_주소를_정하면_공개된다(self) -> None:
        self.client.post(self.url, THEME_FORM | {"is_public": "on"})

        self.trains.refresh_from_db()
        self.assertEqual(
            (self.trains.korean_name, self.trains.slug, self.trains.theme_group, self.trains.is_public),
            ("기차", "trains", "city", True),
        )

    def test_주소_이름_없이는_공개할_수_없다(self) -> None:
        response = self.client.post(self.url, THEME_FORM | {"slug": "", "is_public": "on"})

        self.assertContains(response, "공개하려면 주소 이름이 있어야 해요")

    def test_한글_이름_없이도_공개할_수_있다(self) -> None:
        self.client.post(self.url, THEME_FORM | {"korean_name": "", "is_public": "on"})

        self.trains.refresh_from_db()
        self.assertEqual((self.trains.korean_name, self.trains.is_public), (None, True))

    def test_하위_테마는_한글_이름만_바꾼다(self) -> None:
        lion_knights = Theme.objects.get(source_id=187)
        url = reverse("admin:catalog_theme_change", args=[lion_knights.id])

        self.client.post(url, THEME_FORM | {"korean_name": "사자 기사단", "is_public": "on"})

        lion_knights.refresh_from_db()
        self.assertEqual(
            (lion_knights.korean_name, lion_knights.slug, lion_knights.is_public), ("사자 기사단", None, False)
        )

    def test_한글_이름이_없는_테마만_모아_본다(self) -> None:
        response = self.client.get(reverse("admin:catalog_theme_changelist"), {"korean_name__isempty": "1"})

        self.assertContains(response, "Lion Knights")
        self.assertNotContains(response, "기차")

    def test_주소_이름은_겹치거나_대문자일_수_없다(self) -> None:
        for slug, message in (("castle", "이미 쓰고 있는"), ("Trains", "영어 소문자")):
            with self.subTest(slug):
                response = self.client.post(self.url, THEME_FORM | {"slug": slug})
                self.assertContains(response, message)

    def test_비워_둔_테마가_여럿이어도_저장된다(self) -> None:
        self.client.post(self.url, THEME_FORM | {"korean_name": "", "slug": ""})

        self.trains.refresh_from_db()
        self.assertIsNone(self.trains.slug)

    def test_목록_세_개가_열린다(self) -> None:
        for model in (Theme, LegoSet, CatalogImport):
            response = self.client.get(reverse(f"admin:catalog_{model._meta.model_name}_changelist"))
            self.assertEqual(response.status_code, 200)

    def test_세트는_고치거나_추가할_수_없다(self) -> None:
        self.assertEqual(self.client.get(reverse("admin:catalog_legoset_add")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin:catalog_theme_add")).status_code, 403)
