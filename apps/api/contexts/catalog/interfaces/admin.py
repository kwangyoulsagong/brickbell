from typing import TYPE_CHECKING

from django import forms
from django.contrib import admin
from django.db.models import Model, Q, QuerySet
from django.http import HttpRequest

from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme

# Django 는 실행할 때 제네릭을 받지 않는다. 타입 검사에만 알려 준다.
if TYPE_CHECKING:
    ThemeModelForm = forms.ModelForm[Theme]
    ThemeModelAdmin = admin.ModelAdmin[Theme]
    LegoSetModelAdmin = admin.ModelAdmin[LegoSet]
    CatalogImportModelAdmin = admin.ModelAdmin[CatalogImport]
else:
    ThemeModelForm = forms.ModelForm
    ThemeModelAdmin = LegoSetModelAdmin = CatalogImportModelAdmin = admin.ModelAdmin

# Django 가 받는 칸 하나. 한 줄에 여럿을 묶을 수도 있다.
type FieldGroup = str | list[str] | tuple[str, ...] | tuple[()]

OPERATOR_FIELDS = ["korean_name", "theme_group", "slug", "display_order", "is_public"]
SUB_THEME_FIELDS = ["korean_name"]


class ThemeForm(ThemeModelForm):
    class Meta:
        model = Theme
        fields = OPERATOR_FIELDS
        widgets = {"korean_name": forms.TextInput, "slug": forms.TextInput}

    def clean_korean_name(self) -> str | None:
        return self.cleaned_data["korean_name"] or None

    def clean_slug(self) -> str | None:
        return self.cleaned_data["slug"] or None


@admin.register(Theme)
class ThemeAdmin(ThemeModelAdmin):
    """맨 위 테마의 이름, 묶음, 순서, 공개 여부와 하위 테마의 이름을 정한다. 원본에서 온 값은 볼 수만 있다."""

    form = ThemeForm
    readonly_fields = ["source_name", "source_id", "parent", "missing_since"]
    list_display = ["source_name", "korean_name", "parent", "theme_group", "slug", "display_order", "is_public"]
    list_select_related = ["parent"]
    # "비어 있음"을 고르면 한글 이름이 없는 테마, 맨 위 테마만 모인다
    list_filter = [
        ("korean_name", admin.EmptyFieldListFilter),
        ("parent", admin.EmptyFieldListFilter),
        "theme_group",
        "is_public",
    ]
    search_fields = ["source_name", "korean_name"]
    ordering = ["display_order", "source_name"]

    def get_queryset(self, request: HttpRequest) -> QuerySet[Theme]:
        # 화면에 나오는 두 단계만 보인다. 공개한 테마가 원본에서 아래로 옮겨지면 여기서 주소를 풀 수 있어야 한다.
        return super().get_queryset(request).filter(Q(parent__parent__isnull=True) | Q(slug__isnull=False))

    def get_fields(self, request: HttpRequest, obj: Theme | None = None) -> list[FieldGroup]:
        return ["source_name", "source_id", "parent", *_editable_fields(obj), "missing_since"]

    def save_model(self, request: HttpRequest, obj: Theme, form: ThemeForm, change: bool) -> None:
        # 가져오기가 같은 테마를 고치는 중이어도 원본 컬럼을 옛 값으로 덮지 않는다
        obj.save(update_fields=_editable_fields(obj))

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_delete_permission(self, request: HttpRequest, obj: Theme | None = None) -> bool:
        return False


def _editable_fields(theme: Theme | None) -> list[str]:
    """하위 테마는 칩에 쓰는 이름만 정한다."""
    is_plain_sub_theme = theme is not None and theme.parent_id is not None and theme.slug is None
    return SUB_THEME_FIELDS if is_plain_sub_theme else OPERATOR_FIELDS


class ReadOnly:
    """가져오기만 쓰는 테이블. 운영자는 확인만 한다."""

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_change_permission(self, request: HttpRequest, obj: Model | None = None) -> bool:
        return False

    def has_delete_permission(self, request: HttpRequest, obj: Model | None = None) -> bool:
        return False


@admin.register(LegoSet)
class LegoSetAdmin(ReadOnly, LegoSetModelAdmin):
    list_display = ["set_number", "name", "released_year", "part_count", "theme", "missing_since"]
    list_select_related = ["theme"]
    search_fields = ["set_number", "name"]
    ordering = ["-released_year", "-id"]


@admin.register(CatalogImport)
class CatalogImportAdmin(ReadOnly, CatalogImportModelAdmin):
    list_display = ["run_on", "status", "set_count", "started_at", "finished_at", "failure_reason"]
    ordering = ["-run_on"]
