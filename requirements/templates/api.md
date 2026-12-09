---
id: BB-{번호}
title: {context} > {무엇}
scope: api
related: [BB-{db 스펙}, BB-{web 스펙}]
priority: medium
labels: []
created: YYYY-MM-DD
---

## Summary

지금은 {현재 상태}. {무엇을} {어떻게} 바꾼다.

---

## Domain Explanation

<!-- 도메인 정의. 이 기능의 개념과 규칙을 사람 말로. -->

- **{엔티티/값 객체}**: {무엇인지}. {언제 생기고 언제 바뀌는지}.
- 규칙 1: {예 — 목표가 이하가 되면 알림을 한 번 만든다. 다시 받으려면 사용자가 재설정한다}.
- 규칙 2: {}
- 소속 context: `{pricing}`. 다른 context 와는 {ID 참조 / 이벤트 `{PriceDropped}`} 로만 만난다.

---

## Feature Description

<!-- 기능(유스케이스) 정의. 입력 → 처리 → 결과. -->

### {유스케이스 이름 — RefreshSetPrices}
1. {누가} {무엇을} 요청한다. 권한: {로그인 필요 / 누구나}.
2. {검증}. 실패하면 `{CODE}` — "{해요체 메시지}".
3. {도메인 동작}. 결과로 {이벤트}를 남긴다.
4. 응답: {무엇을 돌려주나}.

---

## API Specs

<!-- 스키마 정의. Strawberry 로 만들 GraphQL. Relay 규격(Node · Connection · input/payload). -->

```graphql
type {LegoSet} implements Node {
  id: ID!
  {setNumber}: String!
}

extend type Query {
  {retiringSets}(first: Int = 20, after: String): {LegoSetConnection}!
}

input {RefreshSetPricesInput} { setId: ID!  clientMutationId: String! }
type {RefreshSetPricesPayload} { prices: [{SellerPrice}!]  nextRefreshAt: DateTime  errors: [UserError!]! }
extend type Mutation { {refreshSetPrices}(input: {RefreshSetPricesInput}!): {RefreshSetPricesPayload}! }
```

| 필드 | 타입 | 설명 |
|---|---|---|

### 에러
| code | 언제 | 메시지 |
|---|---|---|
| `{COOLDOWN}` | {같은 세트를 30분 안에 다시 요청} | {30분 뒤에 다시 새로고침할 수 있어요} |
| `UNAUTHENTICATED` | 로그인 안 함 | 로그인이 필요해요 |

---

## Integration

<!-- DB · 외부 API · 배치 · 트랜잭션 · 락 · 검증 -->

### 1. DB
- 쓰는 테이블: `{pricing_price_snapshots}` (스펙 `BB-{db}`). 조회 패턴: {인덱스 이름}.

### 2. 외부 연동
- {쿠팡 파트너스 검색 API}: 사이트 전체 시간당 8회 토큰 버킷(lock.md). 403·429 → 1시간 차단. legal.md §2.

### 3. 트랜잭션 · 락 · 동시성
- 경계: {유스케이스}. 외부 호출은 트랜잭션 밖. 커밋 후 {revalidateTag, 이벤트}.
- 락: {Redis single-flight `refresh:{set_id}` 30분}. 멱등: {clientMutationId 유니크}.

### 4. 배치 (DDD)
| 레이어 | 파일 |
|---|---|
| domain | `contexts/{x}/domain/{}.py` |
| application | `contexts/{x}/application/{}.py` |
| infrastructure | `contexts/{x}/infrastructure/{}.py` |
| interfaces | `contexts/{x}/interfaces/graphql/{}.py` |

### 5. 검증
- 도메인 단위 테스트: {규칙별}. 유스케이스 테스트: 가짜 리포지토리.
- resolver 쿼리 수 단언(N+1). 동시 2회 요청 → 1건.
- `pnpm schema:pull && pnpm relay` 통과, schema.graphql diff 확인.
