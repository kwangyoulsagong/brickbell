from datetime import UTC, datetime
from typing import Any

from django.test import TestCase

from contexts.catalog.application.import_catalog import store_catalog
from contexts.catalog.infrastructure.models import LegoSet, Theme
from contexts.catalog.infrastructure.repositories import OrmCatalogRepository
from contexts.catalog.tests.factories import CASTLE, TRAINS, numbered_sets, source_catalog

PAGE_QUERY = """
query Page($slug: String!, $first: Int!, $after: String, $sort: ThemeSetSort!) {
  themes { name slug }
  theme(slug: $slug) {
    id name setCount firstYear lastYear
    sets(first: $first, after: $after, sort: $sort) {
      edges { cursor node { id setNumber name releasedYear partCount } }
      pageInfo { hasNextPage endCursor }
    }
  }
}
"""


class CatalogGraphQLTest(TestCase):
    def store(self, count: int = 50) -> None:
        catalog = source_catalog([CASTLE, TRAINS], numbered_sets(count))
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

    def test_24개와_48개의_조회_수가_같다(self) -> None:
        self.store(50)

        for first in (24, 48):
            with self.subTest(first), self.assertNumQueries(4):
                self.ask_page(first=first)

    def test_여러_테마의_개수를_한_번에_센다(self) -> None:
        self.store()
        Theme.objects.filter(source_id=233).update(korean_name="기차", slug="trains", is_public=True)

        with self.assertNumQueries(2):
            answer = self.ask("{ themes { slug setCount firstYear } }")

        self.assertEqual(
            answer["data"]["themes"],
            [
                {"slug": "castle", "setCount": 50, "firstYear": 1980},
                {"slug": "trains", "setCount": 0, "firstYear": None},
            ],
        )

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
