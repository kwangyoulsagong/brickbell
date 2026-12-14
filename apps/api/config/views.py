from django.conf import settings
from django.http import HttpRequest
from django.http.response import HttpResponseBase
from django.views.decorators.csrf import csrf_exempt, csrf_protect
from strawberry.django.views import GraphQLView

from config.schema import schema

_view = GraphQLView.as_view(schema=schema, graphql_ide="graphiql" if settings.DEBUG else None)
_csrf_protected_view = csrf_protect(_view)


@csrf_exempt
def graphql(request: HttpRequest) -> HttpResponseBase:
    """로그인 쿠키가 있는 요청만 CSRF 토큰을 확인한다.

    Next.js 서버는 공개 화면을 그릴 때 쿠키 없이 부른다. 쿠키가 없으면 남의 로그인을 훔쳐 쓸 수도 없다.
    """
    if settings.SESSION_COOKIE_NAME in request.COOKIES:
        return _csrf_protected_view(request)
    return _view(request)
