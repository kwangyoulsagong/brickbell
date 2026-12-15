# BrickBell

브릭 팬을 위한 단종 알림과 진열 도우미. 제휴·광고 없이 비영리로 운영한다(`legal.md` §3). pnpm + Turborepo 모노레포(웹) + Django(서버).
설계서: `docs/blueprint.html` · 화면 시안: `docs/design.html`(웹·모바일·스토리보드 탭).

## 워크스페이스

| 경로 | 무엇 | 스택 |
|---|---|---|
| `apps/web` | 웹 화면 | Next.js(App Router) · TypeScript · Relay · Tailwind · FSD |
| `apps/api` | GraphQL 서버 · 관리자 페이지 · 배치 | Django · Strawberry(Relay) · Celery · DDD |
| `packages/design-system` | UI 컴포넌트 | React · Tailwind · cva · Storybook |
| `packages/graphql-schema` | 서버가 내보낸 `schema.graphql` | Relay 컴파일러 입력 |
| `packages/config` | tsconfig · eslint · prettier | |

인프라: PostgreSQL · Redis(Celery 브로커·캐시·호출 제한) · Cloudflare R2(이미지). Kafka는 쓰지 않는다.

## 명령

```bash
brew bundle            # PostgreSQL 18 · Redis 설치 (처음 한 번). Docker 는 쓰지 않는다
pnpm install           # apps/api/.env 도 만든다
pnpm dev               # DB · 웹(4300) · 서버(4800) · 워커 · 스토리북(6006). Ctrl+C 로 DB 까지 끈다
pnpm services:start | services:stop      # PostgreSQL(5433) · Redis(6380)만
pnpm build | lint | typecheck | test     # 서버 검사(ruff · mypy · Django 테스트)도 같이 돈다
pnpm relay             # Relay 컴파일. GraphQL 쿼리를 바꾸면 실행한다
pnpm schema:pull       # apps/api 에서 schema.graphql 내보내 packages/graphql-schema 갱신
pnpm --filter web figure:parts <LDraw 폴더>   # 피겨 부품을 다시 만든다. --prune 은 목록에서 지운 것만 없앤다
pnpm --filter web brick:parts <LDraw 폴더> .data/catalog .data/catalog-parts   # 쌓기 부품과 테마 목록. pnpm dev 를 켜 두고
pnpm storybook         # design-system
cd apps/api && uv run python manage.py runserver | test | makemigrations
cd apps/api && uv run python manage.py import_catalog   # 받아 둔 파일로 세트를 다시 저장한다. 하루 한 번 받기는 워커가 맡는다
```

## 작업 방식 — SDD

`requirements/features/{기능}/BB-{번호}-{요구사항}/` 폴더 하나가 작업 하나다. 루트 `README.md` 에 요구사항과 완료 조건을,
`web.md` · `api.md` · `db.md` 에 레이어별 설계(실측 px · 스키마 · 테이블)를 쓴다. 견본: `requirements/examples/wishlist/`.
오타·훅·설정처럼 동작이 그대로인 작은 손질은 스펙 없이 한다.
파이프라인: `/bb-plan`(요구사항 승인 → 설계·계획 승인) → `/bb-orchestrate` → `/bb-validate` → `/bb-deliver`.
스펙 형식·작업 ID·변경 이력은 `.claude/rules/requirements-management.md`, 템플릿은 `requirements/templates/`.

## 규칙 인덱스 (`.claude/rules/`, 각 200줄 이하)

| 파일 | 언제 |
|---|---|
| `architecture.md` | 항상 — 전체 구조, 경계, context, 렌더링 전략 |
| `requirements-management.md` · `writing-style.md` | 항상 — SDD 스펙(기능 > 요구사항 > 레이어 파일), 설계자 말투 |
| `legal.md` | 항상 — 법적으로 지킬 것, 빼기로 한 기능 |
| `clean-code.md` | 항상 |
| `design.md` · `ui-component.md` · `storybook.md` · `microinteraction.md` | 화면·디자인 시스템 (원시→시멘틱 토큰) |
| `fe-fsd.md` · `graphql.md` · `seo.md` · `streaming-ssr.md` | apps/web (FSD + Relay) |
| `server-ddd.md` · `graphql.md` · `transaction.md` · `lock.md` · `concurrency.md` | apps/api (DDD + Strawberry) |
| `server-db.md` · `migration.md` | DB (PostgreSQL) |

훅: `fsd-layer-check.sh`·`ddd-layer-check.sh`(편집 전 레이어 위반 차단) · `format.sh`(편집 후 prettier·ruff).
리뷰 에이전트: `fsd-reviewer` · `ddd-reviewer`(읽기 전용).

## 코드 스타일 · 커밋

- pnpm 만 쓴다. 파이썬은 uv.
- Prettier: single quote · 120 · trailing comma. Python: ruff(format + lint).
- 커밋: Conventional Commits, **한국어 서술문으로 시작하고 작업 ID 는 끝 괄호** — `feat: 단종 D-day 카드를 홈에 띄운다 (BB-12)`. 괄호 scope(`feat(web):`)는 쓰지 않는다. 작은 손질은 작업 ID 를 뺀다.
- 브랜치: `feat/bb-12-retire-dday` · `fix/…` · `chore/…`. main 직접 push 금지.
- 공개 레포다. 비밀값·개인정보·다른 회사 코드를 커밋하지 않는다.
