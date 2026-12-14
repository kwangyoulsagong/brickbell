"""테스트가 함께 쓰는 작은 원본. 실제 세트 이름과 번호를 줄여 쓴다."""

import csv
import gzip
import io

from contexts.catalog.domain.source_catalog import CatalogTheme, SourceCatalog, SourceSet, build_source_catalog

CASTLE = CatalogTheme(source_id=186, source_name="Castle", parent_source_id=None)
LION_KNIGHTS = CatalogTheme(source_id=187, source_name="Lion Knights", parent_source_id=186)
TRAINS = CatalogTheme(source_id=233, source_name="Train", parent_source_id=None)
MIDDLE_EARTH = [
    CatalogTheme(source_id=561, source_name="The Hobbit and Lord of the Rings", parent_source_id=None),
    CatalogTheme(source_id=562, source_name="The Hobbit", parent_source_id=561),
    CatalogTheme(source_id=566, source_name="The Lord of the Rings", parent_source_id=561),
]
THEMES = [LION_KNIGHTS, CASTLE, TRAINS]

IMAGES = "https://cdn.rebrickable.com/media/sets"
YELLOW_CASTLE = SourceSet("375-2", "Castle", 1978, 775, 186, f"{IMAGES}/375-2.jpg")
FORTRESS = SourceSet("6074-1", "Black Falcon's Fortress", 1986, 430, 187)
FLAG = SourceSet("854029-1", "Lion Knights Sword", 2020, 0, 187)
SETS = [YELLOW_CASTLE, FORTRESS, FLAG]


def source_catalog(themes: list[CatalogTheme] = THEMES, sets: list[SourceSet] = SETS) -> SourceCatalog:
    return build_source_catalog(themes, sets)


def numbered_sets(count: int, theme_source_id: int = 186) -> list[SourceSet]:
    """한 해에 다섯 개씩 나오고 부품 수도 겹친다. 같은 자리에서 순서가 흔들리는지 볼 수 있다."""
    return [
        SourceSet(f"{number}-1", f"Castle {number}", 1980 + number // 5, 10 + number % 5 // 2, theme_source_id)
        for number in range(count)
    ]


def csv_gz(*rows: list[str]) -> bytes:
    text = io.StringIO(newline="")
    csv.writer(text).writerows(rows)
    return gzip.compress(text.getvalue().encode())


THEMES_CSV = csv_gz(["id", "name", "parent_id"], ["186", "Castle", ""], ["187", "Lion Knights", "186"])
SETS_CSV = csv_gz(
    ["set_num", "name", "year", "theme_id", "num_parts", "img_url"],
    ["375-2", "Castle", "1978", "186", "775", f"{IMAGES}/375-2.jpg"],
    ["6074-1", "Black Falcon's Fortress", "1986", "187", "430", "https://example.com/6074-1.jpg"],
)
