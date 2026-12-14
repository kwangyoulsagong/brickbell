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

OPERATOR_FIELDS = ["korean_name", "slug", "display_order", "is_public"]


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
    """맨 위 테마의 이름, 순서, 공개 여부를 정한다. 원본에서 온 값은 볼 수만 있다."""

    form = ThemeForm
    fields = ["source_name", "source_id", *OPERATOR_FIELDS, "missing_since"]
    readonly_fields = ["source_name", "source_id", "missing_since"]
    list_display = ["source_name", "korean_name", "slug", "display_order", "is_public", "missing_since"]
    list_filter = ["is_public"]
    search_fields = ["source_name", "korean_name"]
    ordering = ["display_order", "source_name"]

    def get_queryset(self, request: HttpRequest) -> QuerySet[Theme]:
        # 공개한 테마가 원본에서 하위로 옮겨지면 여기서 주소를 풀 수 있어야 한다
        return super().get_queryset(request).filter(Q(parent__isnull=True) | Q(slug__isnull=False))

    def save_model(self, request: HttpRequest, obj: Theme, form: ThemeForm, change: bool) -> None:
        # 가져오기가 같은 테마를 고치는 중이어도 원본 컬럼을 옛 값으로 덮지 않는다
        obj.save(update_fields=OPERATOR_FIELDS)

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_delete_permission(self, request: HttpRequest, obj: Theme | None = None) -> bool:
        return False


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
