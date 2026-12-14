from datetime import UTC, datetime
from typing import Any

from django.test import TestCase

from contexts.catalog.application.import_catalog import store_catalog
from contexts.catalog.domain.source_catalog import CatalogTheme, SourceCatalog, SourceSet
from contexts.catalog.infrastructure.models import LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository
from contexts.catalog.tests.factories import (
    CASTLE,
    MIDDLE_EARTH,
    THEMES,
    TRAINS,
    YELLOW_CASTLE,
    numbered_sets,
    source_catalog,
)

SMAUG = CatalogTheme(source_id=9002, source_name="Smaug", parent_source_id=562)
HOBBIT_AND_TRAIN_SETS = [
    SourceSet("79018-1", "The Lonely Mountain", 2014, 866, SMAUG.source_id),
    SourceSet("79003-1", "An Unexpected Gathering", 2012, 652, 562),
    SourceSet("9474-1", "The Battle of Helm's Deep", 2012, 600, 566),
    SourceSet("40000-1", "Middle-earth", 2012, 10, 561),
    SourceSet("60337-1", "Express Train", 2022, 764, 233),
]

PAGE_QUERY = """
query Page($slug: String!, $first: Int!, $after: String, $sort: ThemeSetSort!) {
  theme(slug: $slug) {
    id name setCount firstYear lastYear
    subThemes { code name setCount }
    sets(first: $first, after: $after, sort: $sort) {
      edges { cursor node { id setNumber name releasedYear partCount } }
      pageInfo { hasNextPage endCursor }
    }
  }
}
"""


IMAGE_QUERY = """
query Images($id: ID!) {
  theme(slug: "castle") { sets { edges { node { imageUrl } } } }
  node(id: $id) { ... on LegoSet { imageUrl } }
}
"""


class CatalogGraphQLTest(TestCase):
    def store(self, count: int = 50) -> None:
        self.store_catalog(source_catalog([CASTLE, TRAINS], numbered_sets(count)))

    def store_catalog(self, catalog: SourceCatalog) -> None:
        store_catalog(OrmCatalogRepository(), catalog, datetime(2026, 12, 14, tzinfo=UTC).date())

    def ask(self, query: str, **variables: object) -> dict[str, Any]:
        response = self.client.post(
            "/graphql", {"query": query, "variables": variables}, content_type="application/json"
        )
        answer: dict[str, Any] = response.json()
        return answer

    def ask_page(self, **changes: object) -> dict[str, Any]:
        variables = {"slug": "castle", "first": 24, "after": None, "sort": "NEWEST"} | changes
        return self.ask(PAGE_QUERY, **variables)

    def test_끝까지_이어_읽어도_빠지거나_겹치지_않고_같은_해에는_부품이_많은_것부터_온다(self) -> None:
        self.store(50)

        for sort in ("NEWEST", "OLDEST"):
            with self.subTest(sort):
                numbers: list[str] = []
                places: list[tuple[int, int]] = []
                after, has_next = None, True
                while has_next:
                    sets = self.ask_page(after=after, sort=sort, first=7)["data"]["theme"]["sets"]
                    numbers += [edge["node"]["setNumber"] for edge in sets["edges"]]
                    places += [(edge["node"]["releasedYear"], edge["node"]["partCount"]) for edge in sets["edges"]]
                    after, has_next = sets["pageInfo"]["endCursor"], sets["pageInfo"]["hasNextPage"]
                self.assertEqual((len(numbers), len(set(numbers))), (50, 50))
                year_direction = -1 if sort == "NEWEST" else 1
                self.assertEqual(places, sorted(places, key=lambda place: (year_direction * place[0], -place[1])))

    def ask_images(self) -> tuple[str | None, str | None]:
        """같은 세트를 목록으로 물었을 때와 하나로 물었을 때의 사진 주소"""
        set_id = self.ask_page()["data"]["theme"]["sets"]["edges"][0]["node"]["id"]
        answer = self.ask(IMAGE_QUERY, id=set_id)["data"]
        return answer["theme"]["sets"]["edges"][0]["node"]["imageUrl"], answer["node"]["imageUrl"]

    def test_사진_주소를_주고_껐으면_null_을_준다(self) -> None:
        self.store_catalog(source_catalog([CASTLE], [YELLOW_CASTLE]))
        self.assertEqual(self.ask_images(), (YELLOW_CASTLE.image_url, YELLOW_CASTLE.image_url))

        with self.settings(CATALOG_SHOWS_IMAGES=False):
            self.assertEqual(self.ask_images(), (None, None))

        LegoSet.objects.update(is_image_hidden=True)
        self.assertEqual(self.ask_images(), (None, None))

    def test_24개와_48개의_조회_수가_같다(self) -> None:
        self.store(50)

        for first in (24, 48):
            with self.subTest(first), self.assertNumQueries(5):
                self.ask_page(first=first)

    def test_여러_테마의_개수를_한_번에_센다(self) -> None:
        query = "{ themes { name slug group setCount firstYear lastYear } }"
        self.store()

        with self.assertNumQueries(2):
            one = self.ask(query)["data"]["themes"]

        self.store_catalog(
            source_catalog([*THEMES, *MIDDLE_EARTH, SMAUG], [*numbered_sets(50), *HOBBIT_AND_TRAIN_SETS])
        )
        with self.assertNumQueries(2):
            three = self.ask(query)["data"]["themes"]

        self.assertEqual((len(one), len(three)), (1, 3))

    def test_묶음과_운영자_순서와_세트_수_순서로_주고_세트가_없으면_뺀다(self) -> None:
        towns = [CatalogTheme(52, "City", None), CatalogTheme(50, "Town", None), CatalogTheme(1, "Technic", None)]
        sets = [*numbered_sets(5), SourceSet("t1-1", "Train", 1990, 9, 233), SourceSet("c1-1", "City", 1990, 9, 52)]
        sets += [SourceSet("c2-1", "City", 1991, 9, 52), SourceSet("w1-1", "Town", 1991, 9, 50)]
        self.store_catalog(source_catalog([CASTLE, TRAINS, *towns], sets))
        Theme.objects.filter(source_id=50).update(display_order=5)

        themes = self.ask("{ themes { slug group } }")["data"]["themes"]

        self.assertEqual(
            [(theme["slug"], theme["group"]) for theme in themes],
            [("castle", "ADVENTURE"), ("town", "CITY"), ("city", "CITY"), ("train", "CITY")],
        )

    def test_하위_테마만_골라_읽는다(self) -> None:
        self.store_catalog(source_catalog([*THEMES, *MIDDLE_EARTH, SMAUG], HOBBIT_AND_TRAIN_SETS))

        def numbers(sub_theme: int | None) -> list[str]:
            query = """query($sub: Int) { theme(slug: "the-hobbit-and-lord-of-the-rings") {
              subThemes { code name setCount }
              sets(subTheme: $sub) { edges { node { setNumber } } }
            } }"""
            theme = self.ask(query, sub=sub_theme)["data"]["theme"]
            self.assertEqual(
                theme["subThemes"],
                [
                    {"code": 562, "name": "The Hobbit", "setCount": 2},
                    {"code": 566, "name": "The Lord of the Rings", "setCount": 1},
                ],
            )
            return [edge["node"]["setNumber"] for edge in theme["sets"]["edges"]]

        self.assertEqual(numbers(None), ["79018", "79003", "9474", "40000"])
        self.assertEqual(numbers(562), ["79018", "79003"])
        self.assertEqual(numbers(566), ["9474"])
        # 없는 번호, 다른 테마의 하위, 한 단계 더 아래
        for code in (9999, 187, 9002):
            self.assertEqual(numbers(code), [])

    def test_여러_테마의_하위_테마를_한_번에_읽는다(self) -> None:
        self.store_catalog(source_catalog([*THEMES, *MIDDLE_EARTH, SMAUG], [*numbered_sets(5), *HOBBIT_AND_TRAIN_SETS]))

        with self.assertNumQueries(4):
            self.ask("{ themes { subThemes { code } } }")

    def test_부품이_없는_상품은_목록과_개수에서_빠진다(self) -> None:
        self.store(3)
        LegoSet.objects.filter(set_number="0-1").update(part_count=0)

        theme = self.ask_page()["data"]["theme"]

        self.assertEqual((theme["setCount"], len(theme["sets"]["edges"])), (2, 2))

    def test_공개하지_않은_테마는_없는_테마와_똑같이_답한다(self) -> None:
        self.store()
        castle = self.ask_page()["data"]["theme"]
        ids = [castle["id"], castle["sets"]["edges"][0]["node"]["id"]]
        Theme.objects.filter(source_id=186).update(is_public=False)

        self.assertIsNone(self.ask_page()["data"]["theme"])
        self.assertIsNone(self.ask_page(slug="nothing")["data"]["theme"])
        self.assertIsNone(self.ask_page(slug="castle\x00")["data"]["theme"])
        for node_id in ids:
            self.assertIsNone(self.ask("query($id: ID!) { node(id: $id) { id } }", id=node_id)["data"]["node"])

    def test_더_보기는_조회_두_번으로_이어_읽는다(self) -> None:
        self.store()
        theme = self.ask_page()["data"]["theme"]
        query = """query($id: ID!, $after: String) {
          node(id: $id) { ... on Theme { sets(first: 24, after: $after) { edges { node { id } } } } }
        }"""

        with self.assertNumQueries(2):
            answer = self.ask(query, id=theme["id"], after=theme["sets"]["pageInfo"]["endCursor"])

        self.assertEqual(len(answer["data"]["node"]["sets"]["edges"]), 24)

    def test_세트를_전역_ID_로_다시_읽는다(self) -> None:
        self.store()
        node = self.ask_page()["data"]["theme"]["sets"]["edges"][0]["node"]

        answer = self.ask("query($id: ID!) { node(id: $id) { ... on LegoSet { setNumber } } }", id=node["id"])

        self.assertEqual(answer["data"]["node"], {"setNumber": node["setNumber"]})

    def test_잘못된_요청에는_코드로_답한다(self) -> None:
        self.store()

        for changes, code in (
            ({"first": 101}, "INVALID_PAGE_SIZE"),
            ({"first": 0}, "INVALID_PAGE_SIZE"),
            ({"after": "???"}, "INVALID_CURSOR"),
            ({"after": "MTk4MA=="}, "INVALID_CURSOR"),
            ({"after": "MTk4MDoxMDo5OTk5OTk5OTk5OTk5OTk5OTk5OTk5OTk="}, "INVALID_CURSOR"),
        ):
            with self.subTest(changes):
                self.assertEqual(self.ask_page(**changes)["errors"][0]["extensions"]["code"], code)

    def test_같은_목록을_별칭으로_여러_번_부르면_막는다(self) -> None:
        aliases = " ".join(f"a{index}: themes {{ slug }}" for index in range(11))

        with self.assertNumQueries(0):
            self.assertIn("errors", self.ask(f"{{ {aliases} }}"))

    def test_스키마를_살펴보는_깊은_쿼리는_막지_않는다(self) -> None:
        # 지금 스키마에는 8단계를 넘는 길이 없다. GraphiQL 이 깊이 제한에 걸리지 않는지만 본다.
        of_type = "ofType { " * 8 + "name" + " }" * 8

        self.assertNotIn("errors", self.ask(f"{{ __schema {{ types {{ fields {{ type {{ {of_type} }} }} }} }} }}"))
