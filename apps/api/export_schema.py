"""서버 스키마를 packages/graphql-schema 로 내보낸다. `pnpm schema:pull` 이 부른다."""

import os
from pathlib import Path

import django

OUTPUT = Path(__file__).resolve().parents[2] / "packages/graphql-schema/schema.graphql"


def main() -> None:
    os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
    # 리졸버가 모델을 import 하려면 앱이 먼저 준비돼야 해서 schema 를 나중에 부른다
    django.setup()
    from config.schema import schema

    OUTPUT.write_text(schema.as_str() + "\n", encoding="utf-8")


if __name__ == "__main__":
    main()
