from pathlib import Path

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError, CommandParser

from contexts.catalog import container
from contexts.catalog.domain.errors import CatalogImportError


class Command(BaseCommand):
    help = "받아 둔 Rebrickable 파일로 세트를 다시 저장한다. Rebrickable 에 요청하지 않는다."

    def add_arguments(self, parser: CommandParser) -> None:
        parser.add_argument(
            "--folder", type=Path, default=settings.CATALOG_FILES_DIR, help="themes.csv.gz 와 sets.csv.gz 가 있는 폴더"
        )

    def handle(self, *args: object, folder: Path, **options: object) -> None:
        try:
            set_count = container.import_catalog_files(folder).run()
        except CatalogImportError as error:
            raise CommandError(str(error)) from error
        self.stdout.write(f"세트 {set_count:,}개를 확인하고 저장했어요.")
