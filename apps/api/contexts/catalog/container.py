"""유스케이스에 실제 구현을 끼운다."""

from pathlib import Path

from django.conf import settings
from django.utils import timezone

from contexts.catalog.application.browse_themes import BrowseThemes
from contexts.catalog.application.import_catalog import ImportCatalogFiles, ImportTodayCatalog
from contexts.catalog.infrastructure.rebrickable import RebrickableDownload, SavedFiles
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository, OrmImportLog, OrmThemeSetReader


def import_today_catalog() -> ImportTodayCatalog:
    return ImportTodayCatalog(
        source=RebrickableDownload(base_url=settings.CATALOG_SOURCE_URL, folder=settings.CATALOG_FILES_DIR),
        repository=OrmCatalogRepository(),
        log=OrmImportLog(),
        now=timezone.now,
    )


def import_catalog_files(folder: Path) -> ImportCatalogFiles:
    return ImportCatalogFiles(source=SavedFiles(folder), repository=OrmCatalogRepository(), now=timezone.now)


def browse_themes() -> BrowseThemes:
    return BrowseThemes(reader=OrmThemeSetReader(), shows_images=settings.CATALOG_SHOWS_IMAGES)
