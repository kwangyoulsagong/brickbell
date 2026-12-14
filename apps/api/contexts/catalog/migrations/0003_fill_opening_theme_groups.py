from django.apps.registry import Apps
from django.db import migrations
from django.db.backends.base.schema import BaseDatabaseSchemaEditor

# BB-2 에서 이미 공개한 테마 9개. 주소 이름이 있어서 가져오기가 묶음을 채우지 않는다.
OPENING_THEME_IDS_BY_GROUP = {
    "characters": [158],
    "adventure": [147, 186, 435],
    "city": [1, 50, 52],
    "display": [721, 769],
}


def fill_groups(apps: Apps, schema_editor: BaseDatabaseSchemaEditor) -> None:
    themes = apps.get_model("catalog", "Theme").objects.filter(theme_group="other", slug__isnull=False)
    for group, source_ids in OPENING_THEME_IDS_BY_GROUP.items():
        themes.filter(source_id__in=source_ids).update(theme_group=group)


class Migration(migrations.Migration):
    dependencies = [("catalog", "0002_add_theme_group")]

    # 되돌리면 앞 마이그레이션이 컬럼을 지운다. 따로 비울 것이 없다.
    operations = [migrations.RunPython(fill_groups, migrations.RunPython.noop)]
