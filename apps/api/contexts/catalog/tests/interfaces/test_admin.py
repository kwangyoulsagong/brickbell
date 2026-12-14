import threading
from datetime import UTC, datetime

from django.contrib.auth import get_user_model
from django.db import connection, transaction
from django.test import TestCase, TransactionTestCase
from django.urls import reverse

from contexts.catalog.application.import_catalog import store_catalog
from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository
from contexts.catalog.tests.factories import IMAGES, source_catalog

THEME_FORM = {"theme_group": "city", "slug": "trains", "display_order": 5}


class ThemeAdminTest(TestCase):
    def setUp(self) -> None:
        store_catalog(OrmCatalogRepository(), source_catalog(), datetime(2026, 12, 14, tzinfo=UTC).date())
        self.client.force_login(get_user_model().objects.create_superuser("operator"))
        self.trains = Theme.objects.get(source_id=233)
        self.url = reverse("admin:catalog_theme_change", args=[self.trains.id])

    def test_주소를_정하면_공개된다(self) -> None:
        self.client.post(self.url, THEME_FORM | {"is_public": "on"})

        self.trains.refresh_from_db()
        self.assertEqual(
            (self.trains.slug, self.trains.theme_group, self.trains.is_public),
            ("trains", "city", True),
        )

    def test_주소_이름_없이는_공개할_수_없다(self) -> None:
        response = self.client.post(self.url, THEME_FORM | {"slug": "", "is_public": "on"})

        self.assertContains(response, "공개하려면 주소 이름이 있어야 해요")

    def test_주소_이름은_겹치거나_대문자일_수_없다(self) -> None:
        for slug, message in (("castle", "이미 쓰고 있는"), ("Trains", "영어 소문자")):
            with self.subTest(slug):
                response = self.client.post(self.url, THEME_FORM | {"slug": slug})
                self.assertContains(response, message)

    def test_비워_둔_테마가_여럿이어도_저장된다(self) -> None:
        self.client.post(self.url, THEME_FORM | {"slug": ""})

        self.trains.refresh_from_db()
        self.assertIsNone(self.trains.slug)

    def test_목록_세_개가_열리고_하위_테마는_보이지_않는다(self) -> None:
        for model in (Theme, LegoSet, CatalogImport):
            response = self.client.get(reverse(f"admin:catalog_{model._meta.model_name}_changelist"))
            self.assertEqual(response.status_code, 200)

        self.assertNotContains(self.client.get(reverse("admin:catalog_theme_changelist")), "Lion Knights")

    def test_세트와_테마를_추가할_수_없다(self) -> None:
        self.assertEqual(self.client.get(reverse("admin:catalog_legoset_add")).status_code, 403)
        self.assertEqual(self.client.get(reverse("admin:catalog_theme_add")).status_code, 403)


class LegoSetAdminTest(TestCase):
    def setUp(self) -> None:
        self.store()
        self.client.force_login(get_user_model().objects.create_superuser("operator"))
        self.castle = LegoSet.objects.get(set_number="375-2")

    def store(self) -> None:
        store_catalog(OrmCatalogRepository(), source_catalog(), datetime(2026, 12, 14, tzinfo=UTC).date())

    def test_사진만_끌_수_있고_원본_값은_바뀌지_않는다(self) -> None:
        url = reverse("admin:catalog_legoset_change", args=[self.castle.id])

        self.client.post(url, {"is_image_hidden": "on", "name": "바꾼 이름", "image_url": ""})

        before = (self.castle.name, self.castle.image_url)
        self.castle.refresh_from_db()
        self.assertTrue(self.castle.is_image_hidden)
        self.assertEqual((self.castle.name, self.castle.image_url), before)

    def test_여러_세트를_한_번에_끄고_켠다(self) -> None:
        url = reverse("admin:catalog_legoset_changelist")

        for action, hidden_count in (("hide_images", 3), ("show_images", 0)):
            with self.subTest(action):
                ids = list(LegoSet.objects.values_list("id", flat=True))
                self.client.post(url, {"action": action, "_selected_action": ids})
                self.assertEqual(LegoSet.objects.filter(is_image_hidden=True).count(), hidden_count)

    def test_끈_사진은_주소가_바뀌어_다시_가져와도_꺼져_있다(self) -> None:
        LegoSet.objects.update(is_image_hidden=True, image_url=None)

        self.store()

        self.castle.refresh_from_db()
        self.assertEqual((self.castle.is_image_hidden, self.castle.image_url), (True, f"{IMAGES}/375-2.jpg"))


class HideWhileImportingTest(TransactionTestCase):
    def test_가져오는_중에_끄면_기다리지_않고_알려_준다(self) -> None:
        store_catalog(OrmCatalogRepository(), source_catalog(), datetime(2026, 12, 14, tzinfo=UTC).date())
        self.client.force_login(get_user_model().objects.create_superuser("operator"))
        castle = LegoSet.objects.get(set_number="375-2")
        list_url = reverse("admin:catalog_legoset_changelist")
        requests = [
            (list_url, {"action": "hide_images", "_selected_action": [castle.id]}),
            (reverse("admin:catalog_legoset_change", args=[castle.id]), {"is_image_hidden": "on"}),
        ]
        is_locked, can_finish = threading.Event(), threading.Event()

        def import_slowly() -> None:
            with transaction.atomic():
                LegoSet.objects.filter(id=castle.id).update(name="Castle")
                is_locked.set()
                can_finish.wait(10)
            connection.close()

        importing = threading.Thread(target=import_slowly)
        importing.start()
        try:
            is_locked.wait(10)
            for url, form in requests:
                with self.subTest(url):
                    self.assertContains(self.client.post(url, form, follow=True), "가져오는 중이라 바꾸지 못했어요")
        finally:
            can_finish.set()
            importing.join()

        castle.refresh_from_db()
        self.assertFalse(castle.is_image_hidden)
        self.assertContains(self.client.post(*requests[0], follow=True), "세트 1개의 사진을 껐어요")
