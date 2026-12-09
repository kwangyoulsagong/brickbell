---
paths:
  - "apps/web/app/**"
  - "apps/web/src/views/**"
  - "apps/web/src/shared/api/**"
---
# 스트리밍 SSR 규칙 (Next.js App Router + Relay)

## 기본 흐름
1. `app/**/page.tsx`(서버 컴포넌트)가 서버용 Relay 환경으로 페이지 쿼리를 **실행**하고 직렬화 가능한 응답을 만든다.
2. 클라이언트 경계(`'use client'`) 컴포넌트가 그 응답으로 store 를 하이드레이션하고 `usePreloadedQuery`·`useFragment` 로 읽는다.
3. 느린 부분은 `<Suspense fallback={<Skeleton/>}>` 로 감싸 **나중에 스트리밍**한다.

- 서버용 Relay 환경은 **요청마다 새로 만든다**(사용자 간 store 공유 금지). 클라이언트 환경은 싱글턴.
- 서버 fetch 는 쿠키를 그대로 전달하되, 공개 페이지 쿼리는 쿠키 없이 보내 캐시 가능하게 한다.

## 무엇을 먼저, 무엇을 늦게
| 먼저(셸) | 늦게(Suspense) |
|---|---|
| 세트 이름·이미지·스펙·단종 D-day | 판매처 가격 표, 가격 그래프 |
| 테마 목록 첫 페이지 | 댓글 |
| 단종 캘린더 이번 달 | 관심 여부(로그인 사용자) |

- `loading.tsx` 는 라우트 전환용 셸. 페이지 안의 세부 로딩은 `<Suspense>` 로.
- Suspense 경계는 **의미 단위**로(가격 영역 하나, 댓글 영역 하나). 컴포넌트마다 두지 않는다.
- fallback 은 실제 레이아웃과 같은 크기(CLS 0). 300ms 미만이면 보이지 않게 지연.

## 캐시·재검증
- 공개 페이지: `export const revalidate = 3600`. 가격이 바뀌면 서버가 `revalidateTag('set:{번호}')` 호출(배치 끝에서).
- 로그인 사용자 데이터가 섞이면 그 부분만 클라이언트에서 받는다(페이지 전체를 dynamic 으로 만들지 않는다).
- `fetch` 캐시 태그: `set:{번호}`, `theme:{slug}`, `retiring`.

## 에러
- `error.tsx` 는 해요체 안내 + 다시 시도 버튼. Suspense 안쪽 실패는 그 영역만 에러 UI(가격 표만 "가격을 불러오지 못했어요").
- 404 는 `notFound()` → `not-found.tsx`.

## 금지
- 서버 컴포넌트에서 브라우저 API, 클라이언트 컴포넌트에서 서버 전용 모듈(`server-only` 로 막는다)
- 페이지 전체를 `'use client'` 로 만드는 것
- 하이드레이션 불일치를 만드는 값(현재 시각·랜덤)을 서버에서 렌더 — D-day 는 서버 기준일을 응답에 담아 그대로 쓴다

## 검증
- 첫 바이트 후 셸이 먼저 보이고 가격이 뒤에 들어오는지(Network → 스트리밍 청크) 확인.
- 하이드레이션 경고 0, `pnpm build` 출력에서 라우트가 의도한 렌더 방식(○/ƒ/ISR)인지 확인.
