from datetime import UTC, datetime

from django.contrib.auth import get_user_model
from django.test import TestCase
from django.urls import reverse

from contexts.catalog.application.import_catalog import store_catalog
from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository
from contexts.catalog.tests.factories import source_catalog


class ThemeAdminTest(TestCase):
    def setUp(self) -> None:
        store_catalog(OrmCatalogRepository(), source_catalog(), datetime(2026, 12, 14, tzinfo=UTC).date())
        self.client.force_login(get_user_model().objects.create_superuser("operator"))
        self.trains = Theme.objects.get(source_id=233)
        self.url = reverse("admin:catalog_theme_change", args=[self.trains.id])

    def test_이름과_주소를_정하면_공개된다(self) -> None:
        self.client.post(self.url, {"korean_name": "기차", "slug": "trains", "display_order": 5, "is_public": "on"})

        self.trains.refresh_from_db()
        self.assertEqual((self.trains.korean_name, self.trains.slug, self.trains.is_public), ("기차", "trains", True))

    def test_이름_없이는_공개할_수_없다(self) -> None:
        response = self.client.post(self.url, {"korean_name": "", "slug": "", "display_order": 5, "is_public": "on"})

        self.assertContains(response, "공개하려면 한글 이름과 주소 이름이 있어야 해요")

    def test_주소_이름은_겹치거나_대문자일_수_없다(self) -> None:
        for slug, message in (("castle", "이미 쓰고 있는"), ("Trains", "영어 소문자")):
            with self.subTest(slug):
                response = self.client.post(self.url, {"korean_name": "기차", "slug": slug, "display_order": 5})
                self.assertContains(response, message)

    def test_비워_둔_테마가_여럿이어도_저장된다(self) -> None:
        self.client.post(self.url, {"korean_name": "", "slug": "", "display_order": 5})

        self.trains.refresh_from_db()
        self.assertIsNone(self.trains.slug)

    def test_목록_세_개가_열리고_하위_테마는_보이지_않는다(self) -> None:
        for model in (Theme, LegoSet, CatalogImport):
            response = self.client.get(reverse(f"admin:catalog_{model._meta.model_name}_changelist"))
            self.assertEqual(response.status_code, 200)

        self.assertNotContains(self.client.get(reverse("admin:catalog_theme_changelist")), "Lion Knights")

    def test_세트는_고치거나_추가할_수_없다(self) -> None:
        self.assertEqual(self.client.get(reverse("admin:catalog_legoset_add")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin:catalog_theme_add")).status_code, 403)
