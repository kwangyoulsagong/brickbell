---
id: BB-{번호}
title: {화면} > {무엇}
scope: web
related: [BB-{api 스펙}, BB-{db 스펙}]
priority: medium
labels: []
created: YYYY-MM-DD
---

## Summary

지금은 {현재 상태}. {무엇을} {어떻게} 바꾼다.

---

## Layout Explanation

<!-- UI 정의. 위에서 아래로, 바깥에서 안으로. 방향 · 간격 · 여백 · 크기 · 색(시멘틱 토큰) · 글자를 숫자로. writing-style.md §스펙 쓰는 법 -->

### 전체
- 화면 폭 1080px 안에서 {N}단. 왼쪽 {무엇}, 오른쪽 {무엇}(폭 {px}, 스크롤하면 따라온다).
- 720px보다 좁으면 1단으로 바뀌고 {무엇}이 {어디}로 간다.

### {영역 이름}
- {방향}으로 놓이고 사이 간격은 {px}이다. 안쪽 여백은 상하 {px}, 좌우 {px}.
- 배경 `{surface-card}`, 모서리 {px}, 테두리 {없음 | 1px `border-default`}.
- {요소}: {글자 크기 / 굵기 / 시멘틱 색}. {줄 수 넘으면 말줄임 등}.

### 상태
| 상태 | 어떻게 보이나 |
|---|---|
| 로딩 | {Skeleton 모양, 300ms 미만이면 안 보임} |
| 빈 상태 | {문구 — 해요체} |
| 에러 | {문구 + 다시 시도} |
| 비활성 | {무엇이 어떻게 흐려지나} |

---

## Feature Description

<!-- 기능 정의. "사용자가 ~하면 ~된다"로 하나씩. -->

1. {사용자가 ~하면} {~된다}. {실패하면 ~}.
2. 로그인하지 않았으면 {~}.

### 문구
| 위치 | 문구 |
|---|---|
| {버튼} | {알림 켜기} |
| {토스트} | {관심 세트에 넣었어요} |

### 법적 표시 (legal.md)
- {§5 제휴 문구 위치} / 해당 없음 — {이유}

---

## API Specs

<!-- API 정의. 이 화면이 쓰는 쿼리·뮤테이션과 필드만. 서버 스펙을 복사하지 않고 링크한다. -->

- 서버 스펙: `BB-{번호}`

### {SetDetailViewQuery}
```graphql
query SetDetailViewQuery($id: ID!) {
  legoSet(id: $id) { ...SetHeader_set ...PriceTable_set }
}
```

| 필드 | 타입 | 설명 |
|---|---|---|
| {retiresOn} | Date | {공식몰 '마지막 구매 기회' 표시 기준 예상일. 없으면 null} |

### Mutation — {addWish}
- 입력 `{ setId, clientMutationId }` → 결과 `{ wish { id } errors { code message } }`

---

## API Integration

<!-- API 통합. 응답이 화면 어디로 가는지 + 언제 다시 부르나 + 실패하면 + 검증. -->

### 1. 응답 → 화면
| 화면 | 응답 |
|---|---|
| {D-day 숫자} | `{retiresOn}` - 서버 기준일. null 이면 줄 자체를 안 그린다 |

### 2. 조회 동작
- 렌더: {RSC preload + 스트리밍 | 클라이언트}. Suspense 경계: {가격 표}.
- fetch 정책: {store-or-network}. 다시 부르는 때: {새로고침 버튼, mutation 후 updater}.
- 낙관적 갱신: {하트 — optimisticResponse}. 실패하면 {롤백 + 토스트}.

### 3. 배치 (FSD)
| 위치 | 내용 |
|---|---|
| `views/{page}/api` | {페이지 쿼리} |
| `entities/{x}/ui` | {fragment + 표시 컴포넌트} |
| `features/{action}/api` | {mutation} |

### 4. SEO
- {title / description / JSON-LD} / 해당 없음 — {로그인 전용}

### 5. 검증
- {상태별 화면 확인: 로딩·빈·에러·성공}
- {모바일 390px · 다크 모드}
- {실측 수치: 간격 px, 응답 시간}
