from django.core.validators import RegexValidator
from django.db import models
from django.db.models import Q

from contexts.catalog.domain.source_catalog import IMAGE_ADDRESS_PREFIX
from contexts.catalog.domain.theme_labels import ThemeGroup

DEFAULT_DISPLAY_ORDER = 1000


class Theme(models.Model):
    """원본 테마. source_* · parent · missing_since 는 가져오기가, 나머지는 운영자가 고친다."""

    class Group(models.TextChoices):
        CHARACTERS = ThemeGroup.CHARACTERS.value, "영화와 캐릭터"
        ADVENTURE = ThemeGroup.ADVENTURE.value, "성과 모험"
        SPACE = ThemeGroup.SPACE.value, "우주와 로봇"
        CITY = ThemeGroup.CITY.value, "도시와 탈것"
        DISPLAY = ThemeGroup.DISPLAY.value, "전시와 취미"
        KIDS = ThemeGroup.KIDS.value, "어린이"
        OTHER = ThemeGroup.OTHER.value, "그 밖에"

    source_id = models.IntegerField("원본 번호")
    source_name = models.TextField("원본 이름")
    parent = models.ForeignKey(
        "self", on_delete=models.PROTECT, null=True, blank=True, db_index=False, verbose_name="위 테마"
    )
    # 아직 정하지 않은 주소 이름은 null 이다. 빈 문자열로 두면 slug 유니크에 걸린다.
    slug = models.TextField(  # noqa: DJ001
        "주소 이름",
        null=True,
        blank=True,
        validators=[RegexValidator(r"^[a-z0-9]+(-[a-z0-9]+)*\Z", "영어 소문자, 숫자, 하이픈만 쓸 수 있어요")],
        help_text="주소에 쓰여요. 예: star-wars",
    )
    theme_group = models.TextField("묶음", choices=Group, default=Group.OTHER, db_default=Group.OTHER)
    display_order = models.IntegerField(
        "순서",
        default=DEFAULT_DISPLAY_ORDER,
        help_text="묶음 안에서 작은 숫자가 앞에 와요. 같으면 세트가 많은 테마가 먼저예요",
    )
    is_public = models.BooleanField("공개", default=False)
    missing_since = models.DateField("원본에서 사라진 날", null=True, blank=True)

    class Meta:
        db_table = "catalog_themes"
        verbose_name = verbose_name_plural = "테마"
        constraints = [
            models.UniqueConstraint(fields=["source_id"], name="uq_catalog_themes_source_id"),
            models.UniqueConstraint(
                fields=["slug"], name="uq_catalog_themes_slug", violation_error_message="이미 쓰고 있는 주소 이름이에요"
            ),
            models.CheckConstraint(
                condition=Q(is_public=False) | Q(slug__isnull=False),
                name="ck_catalog_themes_public_has_slug",
                violation_error_message="공개하려면 주소 이름이 있어야 해요",
            ),
            models.CheckConstraint(
                condition=Q(theme_group__in=[group.value for group in ThemeGroup]),
                name="ck_catalog_themes_theme_group",
            ),
        ]

    def __str__(self) -> str:
        return self.source_name


class LegoSet(models.Model):
    """원본 세트. 사진은 주소만 저장하고 파일은 두지 않는다 — legal.md §3"""

    set_number = models.TextField("세트 번호")
    name = models.TextField("이름")
    released_year = models.IntegerField("나온 해")
    part_count = models.IntegerField("부품 수")
    theme = models.ForeignKey(Theme, on_delete=models.PROTECT, db_index=False, related_name="+", verbose_name="테마")
    root_theme = models.ForeignKey(
        Theme, on_delete=models.PROTECT, db_index=False, related_name="+", verbose_name="맨 위 테마"
    )
    missing_since = models.DateField("원본에서 사라진 날", null=True, blank=True)
    image_url = models.TextField("사진 주소", null=True, blank=True)  # noqa: DJ001
    is_image_hidden = models.BooleanField(
        "사진 끄기",
        default=False,
        db_default=False,
        help_text="켜면 사진 대신 브릭 그림이 나와요. 한 시간쯤 뒤에 반영돼요. 바로 내리려면 웹 캐시를 지우세요",
    )

    class Meta:
        db_table = "catalog_sets"
        verbose_name = verbose_name_plural = "세트"
        constraints = [
            models.UniqueConstraint(fields=["set_number"], name="uq_catalog_sets_set_number"),
            models.CheckConstraint(condition=Q(part_count__gte=0), name="ck_catalog_sets_part_count"),
            models.CheckConstraint(
                condition=Q(image_url__isnull=True) | Q(image_url__startswith=IMAGE_ADDRESS_PREFIX),
                name="ck_catalog_sets_image_url",
            ),
        ]
        indexes = [
            models.Index(
                fields=["root_theme", "released_year"],
                name="ix_catalog_sets_root_year",
                condition=Q(part_count__gt=0),
            ),
        ]

    def __str__(self) -> str:
        return f"{self.set_number} {self.name}"


class CatalogImport(models.Model):
    """하루치 가져오기 시도. 날짜 유니크가 하루 한 번을 지킨다 — legal.md §2"""

    class Status(models.TextChoices):
        RUNNING = "running", "가져오는 중"
        SUCCEEDED = "succeeded", "성공"
        FAILED = "failed", "실패"

    run_on = models.DateField("날짜")
    status = models.TextField("결과", choices=Status, default=Status.RUNNING)
    started_at = models.DateTimeField("시작")
    finished_at = models.DateTimeField("끝", null=True, blank=True)
    set_count = models.IntegerField("세트 수", null=True, blank=True)
    failure_reason = models.TextField("실패한 이유", null=True, blank=True)  # noqa: DJ001

    class Meta:
        db_table = "catalog_imports"
        verbose_name = verbose_name_plural = "가져온 기록"
        constraints = [
            models.UniqueConstraint(fields=["run_on"], name="uq_catalog_imports_run_on"),
            models.CheckConstraint(
                condition=Q(status__in=["running", "succeeded", "failed"]), name="ck_catalog_imports_status"
            ),
        ]

    def __str__(self) -> str:
        return f"{self.run_on} {self.get_status_display()}"
