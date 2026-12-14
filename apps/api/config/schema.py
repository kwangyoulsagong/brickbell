import strawberry


@strawberry.type
class Query:
    @strawberry.field(description="서버가 요청을 받을 수 있으면 ok")
    def health(self) -> str:
        return "ok"


schema = strawberry.Schema(query=Query)
