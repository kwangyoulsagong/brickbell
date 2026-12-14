---
paths:
  - "apps/web/**"
---
# 프론트 FSD 규칙 (apps/web)

## 레이어와 방향
```
app(라우팅, Next) → views(5) → widgets(4) → features(3) → entities(2) → shared(1)
```
- 위에서 아래로만 import. 같은 레이어의 **다른 slice 를 import 하지 않는다**(cross-slice 금지).
- Next 의 `app/` 디렉터리가 FSD `pages` 와 겹치므로 페이지 레이어 이름은 **`views`** 로 쓴다.
- `app/**/page.tsx` 는 얇게: params 파싱 → 서버 쿼리 preload → `views/*` 렌더. 로직을 두지 않는다.
- 크로스 레이어는 alias(`@/shared`, `@/entities/...`), 같은 slice 안은 상대 경로.
- 모든 slice 는 `index.ts` 공개 API 로만 노출. slice 내부 파일을 바깥에서 직접 import 금지.
- 예외 하나: 서버 화면이 값 몇 개만 쓰는데 `index.ts` 를 부르면 클라이언트 코드까지 딸려 올 때, 그 값만 모은 `server.ts` 를 두 번째 공개 API 로 둔다(`@/entities/figure/server`, `@/shared/api/relay/server`).

## 디렉터리
```
apps/web/
├── app/                      # 라우트·layout·loading·error·metadata (Next)
└── src/
    ├── views/{page}/         # 페이지 조합 + 페이지 쿼리(*Query)
    ├── widgets/{block}/      # 여러 entity·feature 조합 블록
    ├── features/{action}/    # 사용자 행동 하나 (toggle-wish, refresh-price, set-target-price)
    ├── entities/{domain}/    # lego-set, price, retirement, post, cabinet
    └── shared/               # api(relay env), ui, lib, config, types
```
slice 세그먼트: `ui/` · `model/`(타입·상수·스토어) · `api/`(fragment·mutation·query) · `lib/`(순수 함수·훅).

## Relay 를 어디에 두나 (graphql.md 와 함께)
| 무엇 | 어디 |
|---|---|
| Fragment (`*_set`, `*_price`) | 그 데이터를 **표시하는** entity/widget 의 `ui` 컴포넌트 옆 |
| Query (`*Query`) | `views/{page}/api` — 페이지당 하나가 기본 |
| Mutation | 행동을 소유한 `features/{action}/api` |
| Relay Environment·fetch 함수 | `shared/api/relay` |
| `__generated__` | 컴파일러가 만든다. 손대지 않고 커밋한다 |

- 부모는 자식 fragment 를 spread 만 하고 그 필드를 읽지 않는다(데이터 마스킹 유지).
- 다른 slice 의 fragment 를 spread 하는 것은 위 레이어에서만(views·widgets).

## 상태
- 서버 데이터는 Relay store 가 유일한 진실원. 복사해 다른 스토어에 넣지 않는다.
- UI 상태는 컴포넌트 `useState`, 여러 컴포넌트 공유는 slice `model/` 의 Zustand. URL 로 표현할 수 있는 상태(필터·탭·페이지)는 search params.

## 금지
- 상향·cross-slice import, slice 내부 경로 직접 import
- `app/` 에 비즈니스 로직, `shared` 에 도메인 지식
- `any`, default export(Next 가 요구하는 page·layout 제외), `class`
- 훅 PreToolUse 검사: `.claude/hooks/fsd-layer-check.sh`
