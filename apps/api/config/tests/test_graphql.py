from django.test import Client, SimpleTestCase

QUERY = {"query": "{ health }"}


class GraphQLEndpointTest(SimpleTestCase):
    def setUp(self) -> None:
        self.client = Client(enforce_csrf_checks=True)

    def test_health_를_물으면_ok_를_준다(self) -> None:
        response = self.client.post("/graphql", QUERY, content_type="application/json")

        self.assertEqual(response.json()["data"], {"health": "ok"})

    def test_로그인_쿠키가_있는데_CSRF_토큰이_없으면_막는다(self) -> None:
        self.client.cookies["sessionid"] = "any-session"

        response = self.client.post("/graphql", QUERY, content_type="application/json")

        self.assertEqual(response.status_code, 403)
