from django.contrib.auth.models import AbstractUser


class User(AbstractUser):
    """회원. 첫 마이그레이션 뒤에는 사용자 모델을 바꾸기 어려워 비어 있어도 먼저 만든다."""

    class Meta(AbstractUser.Meta):
        db_table = "accounts_users"
