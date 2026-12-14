class CatalogImportError(Exception):
    """가져오기를 멈추는 이유. 문장이 그대로 관리자 페이지에 남는다."""


class SourceUnavailableError(CatalogImportError):
    """파일을 받지 못했다."""


class InvalidSourceError(CatalogImportError):
    """받은 파일을 믿을 수 없다."""
