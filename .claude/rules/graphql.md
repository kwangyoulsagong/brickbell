---
paths:
  - "apps/web/**"
  - "apps/api/**"
  - "packages/graphql-schema/**"
---
# GraphQL · Relay 규칙

## 계약
- **스키마는 서버 code-first(Strawberry)** 가 소유. `pnpm schema:pull` → `packages/graphql-schema/schema.graphql`. 손 편집 금지.
- 스키마 변경 PR 은 `schema.graphql` diff 를 반드시 포함. **파괴적 변경**(필드 삭제·타입 변경·nullable→non-null 인자)은 `@deprecated(reason)` 로 한 릴리스 이상 둔 뒤 삭제.
- Relay 규격을 지킨다: `Node` 인터페이스 + 전역 ID(`node(id:)`), 목록은 **Connection**(`edges{cursor node}`·`pageInfo`), mutation 은 단일 `input` 인자 + payload 타입.

## 이름
| 대상 | 규칙 | 예 |
|---|---|---|
| 타입 | PascalCase 명사 | `LegoSet`, `PriceSnapshot` |
| 필드 | camelCase | `retiresAt`, `releasedYear` |
| enum | 대문자 스네이크 | `RetirementStatus.LAST_CHANCE` |
| query 필드 | 명사 | `legoSet(id)`, `retiringSets(first, after)` |
| mutation | 동사+명사 | `addWish`, `refreshSetPrices`, `setTargetPrice` |
| input/payload | `{Mutation}Input` / `{Mutation}Payload` | `AddWishInput` |
| Relay 문서 | `{Module}{Name}{Query|Mutation|Fragment}` | `SetDetailViewQuery`, `SetCard_set` |

## 서버 (Strawberry)
- resolver 는 `interfaces/graphql` 에만. resolver 는 application 서비스를 부르고 결과를 GraphQL 타입으로 바꾸기만 한다.
- **N+1 금지**: 연관 조회는 DataLoader(요청 단위 생성). 목록 resolver 에서 ORM 을 반복 호출하지 않는다.
- 보호 장치: 쿼리 깊이 ≤ 8, 복잡도 상한, `first` 최대 100. 프로덕션은 **persisted query 만 허용**(Relay 컴파일러 산출 id).
- 에러: 사용자 입력 오류는 payload 의 `errors: [UserError{code, message, field}]` 로 돌려준다(예외 아님). 권한·미인증은 GraphQL error + `extensions.code`(`UNAUTHENTICATED`·`FORBIDDEN`). 메시지는 해요체 한국어.
- 인증: 세션 쿠키(SameSite=Lax, HttpOnly) + CSRF 토큰 헤더. mutation 은 로그인 필수가 기본.
- 댓글 같은 무거운 필드는 별도 필드로 분리해 클라이언트가 `@defer`/Suspense 로 늦게 받을 수 있게 한다.

## 클라이언트 (Relay)
- fragment 를 컴포넌트에 붙인다(colocation). 컴포넌트는 자기 fragment 필드만 읽는다.
- 페이지 쿼리는 서버에서 preload(`streaming-ssr.md`), 클라이언트는 `usePreloadedQuery`·`useFragment`.
- 목록은 `usePaginationFragment` + `@connection(key)`. 새로고침은 `useRefetchableFragment`.
- mutation: `useMutation` + `optimisticResponse`(하트·토글) + `updater` 는 connection 에만. 실패 시 Relay 가 롤백 → 토스트.
- 중복 클릭: `isInFlight` 동안 버튼 비활성.
- fetch 정책: 공개 데이터 `store-or-network`, 로그인 사용자 데이터 `store-and-network`.

## 검증
- `pnpm relay` 가 에러 없이 끝나야 한다(스키마와 문서 불일치를 여기서 잡는다).
- 서버: 스키마 스냅샷 테스트 + resolver 단위 테스트 + 쿼리 수(N+1) 단언 테스트.
