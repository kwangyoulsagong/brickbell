from typing import TYPE_CHECKING, Any

from django import forms
from django.contrib import admin, messages
from django.db import OperationalError, transaction
from django.db.models import Model, Q, QuerySet
from django.http import HttpRequest, HttpResponse, HttpResponseRedirect

from contexts.catalog.infrastructure.models import CatalogImport, LegoSet, Theme

# Django 는 실행할 때 제네릭을 받지 않는다. 타입 검사에만 알려 준다.
if TYPE_CHECKING:
    ThemeModelForm = forms.ModelForm[Theme]
    LegoSetModelForm = forms.ModelForm[LegoSet]
    ThemeModelAdmin = admin.ModelAdmin[Theme]
    LegoSetModelAdmin = admin.ModelAdmin[LegoSet]
    CatalogImportModelAdmin = admin.ModelAdmin[CatalogImport]
else:
    ThemeModelForm = LegoSetModelForm = forms.ModelForm
    ThemeModelAdmin = LegoSetModelAdmin = CatalogImportModelAdmin = admin.ModelAdmin

OPERATOR_FIELDS = ["theme_group", "slug", "display_order", "is_public"]


class ThemeForm(ThemeModelForm):
    class Meta:
        model = Theme
        fields = OPERATOR_FIELDS
        widgets = {"slug": forms.TextInput}

    def clean_slug(self) -> str | None:
        return self.cleaned_data["slug"] or None


@admin.register(Theme)
class ThemeAdmin(ThemeModelAdmin):
    """맨 위 테마의 묶음, 주소 이름, 순서, 공개 여부를 정한다. 원본에서 온 값은 볼 수만 있다."""

    form = ThemeForm
    fields = ["source_name", "source_id", *OPERATOR_FIELDS, "missing_since"]
    readonly_fields = ["source_name", "source_id", "missing_since"]
    list_display = ["source_name", "theme_group", "slug", "display_order", "is_public", "missing_since"]
    list_filter = ["theme_group", "is_public"]
    search_fields = ["source_name"]
    ordering = ["display_order", "source_name"]

    def get_queryset(self, request: HttpRequest) -> QuerySet[Theme]:
        # 공개한 테마가 원본에서 하위로 옮겨지면 여기서 주소를 풀 수 있어야 한다.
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


IMPORT_IN_PROGRESS = "지금 세트를 가져오는 중이라 바꾸지 못했어요. 1분 뒤에 다시 해 주세요"


def _lock_without_waiting(queryset: QuerySet[LegoSet]) -> list[int]:
    """가져오기가 잠근 세트면 바로 OperationalError 를 낸다. 기다리면 statement_timeout 에 걸린다."""
    return list(queryset.select_for_update(nowait=True, of=("self",)).values_list("id", flat=True))


@admin.register(LegoSet)
class LegoSetAdmin(LegoSetModelAdmin):
    """사진만 끄고 켤 수 있다. 원본에서 온 값은 볼 수만 있다."""

    readonly_fields = ["set_number", "name", "released_year", "part_count", "theme", "image_url", "missing_since"]
    fields = [*readonly_fields, "is_image_hidden"]
    list_display = ["set_number", "name", "released_year", "part_count", "theme", "is_image_hidden", "missing_since"]
    list_filter = ["is_image_hidden"]
    list_select_related = ["theme"]
    search_fields = ["set_number", "name"]
    ordering = ["-released_year", "-id"]
    actions = ["hide_images", "show_images"]

    @admin.action(description="고른 세트의 사진 끄기", permissions=["change"])
    def hide_images(self, request: HttpRequest, queryset: QuerySet[LegoSet]) -> None:
        self._switch_images(request, queryset, is_hidden=True)

    @admin.action(description="고른 세트의 사진 켜기", permissions=["change"])
    def show_images(self, request: HttpRequest, queryset: QuerySet[LegoSet]) -> None:
        self._switch_images(request, queryset, is_hidden=False)

    def _switch_images(self, request: HttpRequest, queryset: QuerySet[LegoSet], *, is_hidden: bool) -> None:
        try:
            with transaction.atomic():
                rows = LegoSet.objects.filter(id__in=_lock_without_waiting(queryset))
                count = rows.update(is_image_hidden=is_hidden)
        except OperationalError:
            self.message_user(request, IMPORT_IN_PROGRESS, messages.ERROR)
            return
        self.message_user(request, f"세트 {count}개의 사진을 {'껐어요' if is_hidden else '켰어요'}")

    def changeform_view(
        self,
        request: HttpRequest,
        object_id: str | None = None,
        form_url: str = "",
        extra_context: dict[str, Any] | None = None,
    ) -> HttpResponse:
        try:
            return super().changeform_view(request, object_id, form_url, extra_context)
        except OperationalError:
            self.message_user(request, IMPORT_IN_PROGRESS, messages.ERROR)
            return HttpResponseRedirect(request.get_full_path())

    def save_model(self, request: HttpRequest, obj: LegoSet, form: LegoSetModelForm, change: bool) -> None:
        _lock_without_waiting(LegoSet.objects.filter(id=obj.id))
        # 가져오기가 고친 원본 컬럼을 옛 값으로 덮지 않는다
        obj.save(update_fields=["is_image_hidden"])

    def has_add_permission(self, request: HttpRequest) -> bool:
        return False

    def has_delete_permission(self, request: HttpRequest, obj: LegoSet | None = None) -> bool:
        return False


@admin.register(CatalogImport)
class CatalogImportAdmin(ReadOnly, CatalogImportModelAdmin):
    list_display = ["run_on", "status", "set_count", "started_at", "finished_at", "failure_reason"]
    ordering = ["-run_on"]
