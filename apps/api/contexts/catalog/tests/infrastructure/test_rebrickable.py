import gzip
import tempfile
from collections.abc import Callable
from pathlib import Path
from unittest import TestCase, mock

import httpx

from contexts.catalog.domain.errors import InvalidSourceError, SourceUnavailableError
from contexts.catalog.infrastructure import rebrickable
from contexts.catalog.infrastructure.rebrickable import RebrickableDownload, SavedFiles, read_catalog
from contexts.catalog.tests.factories import IMAGES, SETS_CSV, THEMES_CSV, csv_gz

HEADER = ["set_num", "name", "year", "theme_id", "num_parts", "img_url"]


class ReadCatalogTest(TestCase):
    def test_모르는_컬럼은_읽지_않고_세트를_읽는다(self) -> None:
        catalog = read_catalog(THEMES_CSV, SETS_CSV)

        self.assertEqual(catalog.sets["375-2"].released_year, 1978)
        self.assertEqual(catalog.sets["6074-1"].root_theme_source_id, 186)

    def test_정해_둔_곳의_사진_주소만_읽고_세트는_모두_들어온다(self) -> None:
        catalog = read_catalog(THEMES_CSV, SETS_CSV)

        self.assertEqual(catalog.sets["375-2"].image_url, f"{IMAGES}/375-2.jpg")
        self.assertIsNone(catalog.sets["6074-1"].image_url)

    def test_믿을_수_없는_세트_파일은_막는다(self) -> None:
        broken = {
            "컬럼이 없다": csv_gz(HEADER[:-1], ["375-2", "Castle", "1978", "186", "775"]),
            "숫자가 아니다": csv_gz(HEADER, ["375-2", "Castle", "작년", "186", "775"]),
            "비어 있다": csv_gz(HEADER, ["375-2", "Castle"]),
            "압축을 풀 수 없다": b"<html>Payment Required</html>",
            "중간에 잘렸다": SETS_CSV[:-20],
            "CSV 로 읽을 수 없다": gzip.compress(b"\xff\xfe\x00"),
        }

        for reason, sets_file in broken.items():
            with self.subTest(reason), self.assertRaisesRegex(InvalidSourceError, reason):
                read_catalog(THEMES_CSV, sets_file)

    def test_압축을_풀었을_때_너무_크면_멈춘다(self) -> None:
        with (
            mock.patch.object(rebrickable, "MAXIMUM_TEXT_BYTES", 10),
            self.assertRaisesRegex(InvalidSourceError, "너무 크다"),
        ):
            read_catalog(THEMES_CSV, SETS_CSV)


class DownloadTest(TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.folder = Path(folder.name) / "catalog"
        self.requested: list[str] = []

    def fetch_from(self, answer: Callable[[httpx.Request], httpx.Response]) -> None:
        def record(request: httpx.Request) -> httpx.Response:
            self.requested.append(request.url.path)
            return answer(request)

        client = httpx.Client(transport=httpx.MockTransport(record))
        self.addCleanup(client.close)
        with mock.patch("httpx.stream", client.stream):
            RebrickableDownload("https://source.test/files", self.folder).fetch()

    def test_파일_두_개를_한_번씩_받아_폴더에_남긴다(self) -> None:
        files = {"/files/themes.csv.gz": THEMES_CSV, "/files/sets.csv.gz": SETS_CSV}

        self.fetch_from(lambda request: httpx.Response(200, stream=httpx.ByteStream(files[request.url.path])))

        self.assertEqual(self.requested, list(files))
        self.assertEqual(len(SavedFiles(self.folder).fetch().sets), 2)

    def test_거절당하면_거기서_멈춘다(self) -> None:
        for status in (302, 402, 403, 429, 500):
            self.requested.clear()
            with self.subTest(status), self.assertRaisesRegex(SourceUnavailableError, str(status)):
                self.fetch_from(lambda _request, status=status: httpx.Response(status))  # type: ignore[misc]
            self.assertEqual(self.requested, ["/files/themes.csv.gz"])

    def test_연결하지_못하면_이유를_알려_준다(self) -> None:
        def refuse(request: httpx.Request) -> httpx.Response:
            raise httpx.ConnectError("refused", request=request)

        with self.assertRaisesRegex(SourceUnavailableError, "ConnectError"):
            self.fetch_from(refuse)

    def test_너무_큰_파일은_끝까지_받지_않는다(self) -> None:
        with (
            mock.patch.object(rebrickable, "MAXIMUM_DOWNLOAD_BYTES", 10),
            self.assertRaisesRegex(InvalidSourceError, "너무 크다"),
        ):
            self.fetch_from(lambda _request: httpx.Response(200, stream=httpx.ByteStream(THEMES_CSV)))
