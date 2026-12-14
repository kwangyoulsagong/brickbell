from django.contrib.auth import get_user_model
from django.test import TestCase


class UserModelTest(TestCase):
    def test_회원은_accounts_users_테이블에_저장된다(self) -> None:
        user = get_user_model().objects.create_user(username="brick-fan")

        self.assertEqual(user._meta.db_table, "accounts_users")
        self.assertTrue(get_user_model().objects.filter(pk=user.pk).exists())
