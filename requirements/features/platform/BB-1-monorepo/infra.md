# BB-1 모노레포 스캐폴딩 — infra

요구사항과 완료 조건: [README.md](README.md)

지금은 실행되는 코드가 없다. 빈 저장소에서 `pnpm dev` 한 번으로 웹 · 서버 · 스토리북이 뜨는 데까지 간다.
버전은 2026-12-14 에 npm · PyPI · Homebrew 에서 확인했다. 패치 버전은 설치할 때 잠금 파일(`pnpm-lock.yaml`, `uv.lock`)이 고정한다.

## Structure (끝났을 때 모습)

| 위치 | 무엇 |
|---|---|
| `package.json` · `pnpm-workspace.yaml` · `turbo.json` | 작업 공간과 공통 명령 |
| `Brewfile` · `.node-version` | 맥에 설치할 것과 Node 버전 |
| `scripts/` | 개발 서버 켜고 끄기, 스키마 내보내기 |
| `apps/web` | `app/`(라우트)과 `src/`(FSD). 첫 화면 하나 |
| `apps/api` | `config/`(설정 · 스키마), `contexts/accounts`(빈 사용자 모델) |
| `packages/design-system` | 토큰, `Button`, 토큰 페이지 |
| `packages/graphql-schema` | 서버가 내보낸 `schema.graphql` |
| `packages/config` | tsconfig · eslint · prettier 설정 |
| `.data/` | 이 프로젝트만 쓰는 PostgreSQL · Redis 파일. git 에 넣지 않는다 |

`pnpm dev` 를 치면 이런 일이 차례로 일어난다.

1. `.data` 가 비어 있으면 PostgreSQL 을 초기화하고 `brickbell` DB 를 만든다. `apps/api/.env` 가 없으면 `.env.example` 을 복사하고 비밀 키를 새로 만들어 넣는다.
2. PostgreSQL(5433)과 Redis(6380)를 켜고, 응답할 때까지 기다린다.
3. 마이그레이션을 적용한다.
4. 웹(3000) · 서버(8000) · Celery 워커 · 스토리북(6006)을 켠다.
5. `Ctrl+C` 를 누르면 4번을 끄고, 그다음 PostgreSQL 과 Redis 를 끈다.

터미널 창이 강제로 닫히면 5번이 돌지 않을 수 있다. 그때는 `pnpm services:stop` 으로 끈다. 켜진 채로 `pnpm dev` 를 다시 쳐도 새로 켜지 않고 이어서 쓴다.

브라우저는 서버(8000)를 직접 부르지 않는다. 웹이 `/graphql` 을 받아 서버로 넘긴다. 주소가 하나라 로그인 쿠키가 그대로 통하고 CORS 설정이 필요 없다.

## Choices (고른 것)

### 도구와 버전

| 자리 | 고른 것 | 버린 것 | 이유 |
|---|---|---|---|
| Node | 26 (LTS) | — | 이 맥에 26.13 이 이미 있다 |
| 패키지 관리 | pnpm 12 | 지금 깔린 pnpm 9.12 | `package.json` 에 적어 두면 pnpm 이 맞는 버전을 받아 쓴다. 따로 설치하지 않는다 |
| 빌드 묶음 | Turborepo 2.11 | — | 서버 명령도 `apps/api/package.json` 으로 감싸 한 번에 돌린다 |
| 타입스크립트 | **6.0** | 7.0 | `typescript-eslint` 8.75 와 `eslint-config-next` 16.5 가 6.1 미만만 지원한다 |
| 린트 | **ESLint 9.39** | 10 | `eslint-plugin-react` · `import` · `jsx-a11y` 가 9 까지만 지원한다 |
| 웹 | Next.js 16.5 · React 19.3 | — | |
| GraphQL 클라이언트 | Relay 21 | — | Next.js 에 있는 Relay 설정을 쓴다. 따로 babel 을 넣지 않는다 |
| 스타일 | Tailwind 4.3 | Tailwind 3 | 4 는 설정이 JS preset 이 아니라 CSS 다. 토큰에서 CSS 파일을 만들어 준다 |
| 컴포넌트 보기 | Storybook 11 + Vite 8 | Next.js 용 스토리북 | 디자인 시스템은 Next.js 를 모른다 |
| 웹 테스트 | Vitest 5 · Testing Library 16 | Jest | Vite 를 이미 쓴다 |
| 파이썬 | 3.14 (uv 가 설치) | 3.15 | Celery 5.7 이 지원한다고 적은 마지막 버전이 3.14 다. 맥에 있는 3.9 는 건드리지 않는다 |
| 서버 | Django 6.1 | 5.2 LTS | 새로 시작하는 프로젝트다. 다음 LTS 인 6.2 로 옮기기 쉽다 |
| GraphQL 서버 | Strawberry 0.345 | — | 버전이 1.0 전이라 판올림마다 깨질 수 있다. 잠금 파일로 고정한다 |
| 배치 | Celery 5.7 · redis 클라이언트 8.2 | — | Celery 가 쓰는 kombu 5.7 이 redis 6.4 이상 9 미만을 받는다 |
| 파이썬 검사 | ruff 0.17 · mypy 2.4 · django-stubs 6.1 | — | django-stubs 가 mypy 2.5 미만을 요구한다 |
| DB | PostgreSQL 18, 포트 5433 | 지금 돌고 있는 14 | 14 는 다른 프로젝트 것이다 |
| Redis | 8.12, 포트 6380 | Valkey | 규칙과 문서가 Redis 기준이다. 로컬에서 실행만 하니 라이선스(AGPL) 의무는 생기지 않는다 |

### 비어 있던 토큰 값

`design.md` 는 색 이름만 있고 값이 없는 칸이 있다. 아래로 채운다. 괄호는 실제로 놓일 바탕과의 대비다.

| 토큰 | 값 | 쓰는 곳 |
|---|---|---|
| green 50 · 300 | `#E8F5EE` · `#5FD08F` | 가격 내림 바탕(4.50) · 다크 글자(6.95) |
| green 400 | `#3DBB74` | 다크 주 버튼. 글자는 `text-inverse`(6.75) |
| green 700 · 800 | `#156B39` · `#10552D` | 주 버튼 hover(6.57) · 눌림(8.90) |
| orange 50 · 300 · 400 | `#FFF1E6` · `#FFBE8F` · `#FFA25C` | D-day 바탕(4.68) · 다크 에러(11.63) · 다크 D-day(7.33) |
| sky 300 · 600 | `#8CBBF5` · `#1B64C4` | 다크 링크(9.42) · 라이트 링크(5.73) |

규칙과 달라지는 곳이 두 군데 있다. 구현할 때 `design.md` 도 같이 고친다.

- **라이트 링크 색은 sky-500 대신 sky-600.** sky-500 은 흰 바탕에서 3.87 이라 기준 4.5 에 못 미친다. 포커스 링은 3 만 넘으면 되니 sky-500 그대로 둔다.
- **다크 주 버튼의 눌림은 green-500 대신 green-400.** green-500 위의 어두운 글자는 3.97 이다. 눌린 느낌은 크기(.98)로 준다.

### 그 밖에

- 서버 검사도 `pnpm lint` · `typecheck` · `test` 에 묶는다. 명령을 두 벌로 외우지 않아도 된다.
- `pnpm lint` 는 FSD · DDD 레이어 검사 스크립트도 전체 파일에 돌린다. 편집 훅은 Claude 가 고칠 때만 돌기 때문이다.
- 로컬 PostgreSQL 은 비밀번호 없이 `127.0.0.1` 에서만 받는다. 공개 저장소에 적을 비밀번호가 아예 없다.
- 운영에서 허용된 쿼리만 받는 설정(persisted query)은 배포할 때 넣는다. 지금은 운영이 없다.

## Steps (순서)

단계마다 확인 명령이 통과하면 커밋한다. 중간에 멈춰도 앞 단계까지는 그대로 쓸 수 있다.

1. **맥 준비.** `Brewfile` 을 만들고 설치한다. 먼저 `.gitignore` 에 `.data/` 를 넣는다.
   - 확인: `brew bundle check` 가 통과한다. PostgreSQL 14 가 여전히 5432 에서 응답한다.
2. **작업 공간.** pnpm · Turborepo · 공통 설정을 놓는다.
   - 확인: `pnpm install` 이 경고 없이 끝나고 `pnpm -v` 가 12 로 나온다.
3. **로컬 서비스.** PostgreSQL 과 Redis 를 켜고 끄는 스크립트를 만든다.
   - 확인: 켜면 5433 과 6380 이 응답하고, 끄면 둘 다 사라진다. 두 번 켜도 하나만 돈다.
4. **서버.** Django 설정, 빈 `accounts.User`, `health` 쿼리, Celery 앱.
   - 확인: `/graphql` 에 `{ health }` 를 보내면 `"ok"` 가 온다. ruff · mypy · 테스트가 통과한다. 워커가 시험 작업 하나를 끝낸다.
   - 사용자 모델은 **첫 마이그레이션보다 먼저** 만든다. 나중에 바꾸면 DB 를 새로 만들어야 한다.
5. **스키마 길.** `pnpm schema:pull` 로 `schema.graphql` 을 내보낸다.
   - 확인: 두 번 돌려도 파일이 바뀌지 않는다.
6. **디자인 시스템.** 토큰에서 CSS 를 만들고 `Button` 과 토큰 페이지를 올린다.
   - 확인: 스토리북에서 라이트와 다크 색이 `design.md` 와 같다. `text-secondary` 같은 이름이 Tailwind 4 에서 그대로 되는지도 여기서 본다.
7. **웹.** 첫 화면에 `health` 결과와 상표 고지를 그린다.
   - 확인: "서버와 연결됐어요"가 보인다. 서버를 끄고 새로고침하면 "서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요"가 보인다. 이 화면은 캐시하지 않는다.
8. **한 번에.** `pnpm dev` 로 전부 묶고, `README.md` 와 `CLAUDE.md` 의 명령을 실제와 맞춘다.
   - 확인: 새 폴더에 저장소를 받아 처음부터 해 본다. 루트 README 의 완료 조건을 하나씩 체크한다.

## Rollback · Secrets (되돌리기 · 비밀값)

- 코드는 단계별 커밋을 되돌린다. 배포된 것이 없어 되돌려도 잃는 것이 없다.
- 로컬 DB 가 꼬이면 `pnpm services:stop` 뒤 `.data` 를 지운다. 개발용 데이터만 사라진다.
- 설치한 것을 지우려면 `brew uninstall postgresql@18 redis`. PostgreSQL 14 는 남는다.
- `brew bundle` 이 공용 라이브러리를 올리면 PostgreSQL 14 가 멈출 수 있다. 1단계에서 14 가 응답하는지 먼저 보고, 안 되면 다음으로 가지 않는다.

| 환경 변수 | 어디에 | 무엇 |
|---|---|---|
| `DJANGO_SECRET_KEY` | `apps/api/.env` | 비밀 키. 처음 켤 때 자동으로 만든다 |
| `DATABASE_URL` | `apps/api/.env` | 로컬은 비밀번호 없음 |
| `REDIS_URL` | `apps/api/.env` | 로컬은 비밀번호 없음 |
| `API_ORIGIN` | `apps/web/.env.local` | 웹이 요청을 넘길 서버 주소. 없으면 `http://127.0.0.1:8000` |
