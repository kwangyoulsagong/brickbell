import strawberry

from contexts.catalog import container
from contexts.catalog.interfaces.graphql.types import Theme, to_themes


@strawberry.type
class CatalogQuery:
    @strawberry.field(description="세트가 있는 공개 테마 전부. 묶음 순서, 운영자가 정한 순서, 세트가 많은 순서")
    def themes(self) -> list[Theme]:
        directory = container.browse_themes().list_themes()
        return to_themes(directory.themes, directory.summaries)

    @strawberry.field(description="주소 이름으로 찾은 테마. 없거나 공개하지 않았으면 null")
    def theme(self, slug: str) -> Theme | None:
        theme = container.browse_themes().find_theme(slug)
        return to_themes([theme])[0] if theme else None
