import strawberry
from strawberry import relay
from strawberry.extensions import MaxAliasesLimiter, QueryDepthLimiter

from contexts.catalog.interfaces.graphql.queries import CatalogQuery

MAXIMUM_QUERY_DEPTH = 8
MAXIMUM_ALIASES = 10


@strawberry.type
class Query(CatalogQuery):
    node: relay.Node | None = relay.node()

    @strawberry.field(description="서버가 요청을 받을 수 있으면 ok")
    def health(self) -> str:
        return "ok"


# 로그인 없이 부를 수 있다. 깊은 쿼리와, 같은 목록을 별칭으로 여러 번 부르는 쿼리를 막는다 — graphql.md
schema = strawberry.Schema(
    query=Query,
    extensions=[
        lambda: QueryDepthLimiter(max_depth=MAXIMUM_QUERY_DEPTH),
        lambda: MaxAliasesLimiter(max_alias_count=MAXIMUM_ALIASES),
    ],
)
