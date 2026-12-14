"""Rebrickable CSV 를 받아 읽는다. 하루 한 번만 부른다 — legal.md §2"""

import csv
import io
import time
import zlib
from collections.abc import Mapping
from dataclasses import dataclass
from pathlib import Path

import httpx

from contexts.catalog.domain.errors import InvalidSourceError, SourceUnavailableError
from contexts.catalog.domain.source_catalog import CatalogTheme, SourceCatalog, SourceSet, build_source_catalog

THEMES_FILE = "themes.csv.gz"
SETS_FILE = "sets.csv.gz"
DOWNLOAD_SECONDS = 60
MAXIMUM_DOWNLOAD_BYTES = 20 * 1024 * 1024
MAXIMUM_TEXT_BYTES = 100 * 1024 * 1024
GZIP_WINDOW_BITS = 31


@dataclass(frozen=True)
class RebrickableDownload:
    base_url: str
    folder: Path

    def fetch(self) -> SourceCatalog:
        files = {name: self._download(name) for name in (THEMES_FILE, SETS_FILE)}
        # 읽다가 실패해도 무엇을 받았는지 볼 수 있게, 검사하기 전에 남긴다
        self.folder.mkdir(parents=True, exist_ok=True)
        for name, content in files.items():
            (self.folder / name).write_bytes(content)
        return read_catalog(files[THEMES_FILE], files[SETS_FILE])

    def _download(self, name: str) -> bytes:
        deadline = time.monotonic() + DOWNLOAD_SECONDS
        content = bytearray()
        try:
            with httpx.stream("GET", f"{self.base_url}/{name}", timeout=DOWNLOAD_SECONDS) as response:
                if response.status_code != httpx.codes.OK:
                    raise SourceUnavailableError(f"{name}: 원본이 {response.status_code} 로 답했다")
                for chunk in response.iter_raw():
                    content += chunk
                    if len(content) > MAXIMUM_DOWNLOAD_BYTES:
                        raise InvalidSourceError(f"{name}: 파일이 너무 크다")
                    if time.monotonic() > deadline:
                        raise SourceUnavailableError(f"{name}: {DOWNLOAD_SECONDS}초 안에 받지 못했다")
        except httpx.HTTPError as error:
            raise SourceUnavailableError(f"{name}: 받지 못했다 ({type(error).__name__})") from error
        return bytes(content)


@dataclass(frozen=True)
class SavedFiles:
    folder: Path

    def fetch(self) -> SourceCatalog:
        try:
            return read_catalog((self.folder / THEMES_FILE).read_bytes(), (self.folder / SETS_FILE).read_bytes())
        except OSError as error:
            raise SourceUnavailableError(f"{self.folder} 에서 파일을 읽지 못했다") from error


def read_catalog(themes_file: bytes, sets_file: bytes) -> SourceCatalog:
    theme_rows = _read_rows(THEMES_FILE, themes_file, {"id", "name", "parent_id"})
    set_rows = _read_rows(SETS_FILE, sets_file, {"set_num", "name", "year", "theme_id", "num_parts", "img_url"})
    themes = [
        CatalogTheme(
            source_id=_number(row, "id"),
            source_name=_text(row, "name"),
            parent_source_id=_number(row, "parent_id") if row["parent_id"] else None,
        )
        for row in theme_rows
    ]
    sets = [
        SourceSet(
            set_number=_text(row, "set_num"),
            name=_text(row, "name"),
            released_year=_number(row, "year"),
            part_count=_number(row, "num_parts"),
            theme_source_id=_number(row, "theme_id"),
            image_url=row["img_url"],
        )
        for row in set_rows
    ]
    return build_source_catalog(themes, sets)


def _read_rows(name: str, content: bytes, required: set[str]) -> list[dict[str, str | None]]:
    try:
        reader = csv.DictReader(io.StringIO(_unzip(name, content).decode("utf-8"), newline=""), strict=True)
        missing = required - set(reader.fieldnames or [])
        if missing:
            raise InvalidSourceError(f"{name}: 컬럼이 없다 ({', '.join(sorted(missing))})")
        return list(reader)
    except (UnicodeDecodeError, csv.Error) as error:
        raise InvalidSourceError(f"{name}: CSV 로 읽을 수 없다") from error


def _unzip(name: str, content: bytes) -> bytes:
    unzipper = zlib.decompressobj(GZIP_WINDOW_BITS)
    try:
        text = unzipper.decompress(content, MAXIMUM_TEXT_BYTES)
    except zlib.error as error:
        raise InvalidSourceError(f"{name}: 압축을 풀 수 없다") from error
    if unzipper.unconsumed_tail:
        raise InvalidSourceError(f"{name}: 압축을 풀면 너무 크다")
    if not unzipper.eof:
        raise InvalidSourceError(f"{name}: 파일이 중간에 잘렸다")
    return text


def _text(row: Mapping[str, str | None], column: str) -> str:
    value = row[column]
    if not value:
        raise InvalidSourceError(f"{column} 값이 비어 있다")
    return value


def _number(row: Mapping[str, str | None], column: str) -> int:
    value = _text(row, column)
    if not (value.isascii() and value.isdigit()):
        raise InvalidSourceError(f"{column} 값이 숫자가 아니다: {value[:50]}")
    return int(value)
