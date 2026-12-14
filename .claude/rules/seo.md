---
paths:
  - "apps/web/app/**"
  - "apps/web/src/views/**"
---
# SEO 규칙

## 메타
- 모든 공개 라우트에 `generateMetadata`: `title`(`{세트 이름} 가격·단종 정보 | BrickBell`, 60자 이내), `description`(120~160자, 해요체), `alternates.canonical`, Open Graph·Twitter 카드.
- OG 이미지는 `opengraph-image.tsx` 로 생성(LDraw 렌더·브랜드 색). 레고 공식 이미지 금지(`legal.md` §3).
- 로그인 전용 화면(관심 세트·알림 설정)·검색 결과·필터 조합 URL 은 `robots: { index: false }`.

## 구조화 데이터 (JSON-LD)
- 세트 상세: `Product`(name, sku=세트 번호, brand 는 쓰지 않음 — 상표 오인 방지, image, `offers` 는 제휴 판매처 최저가·`priceCurrency: KRW`·`availability`). 가격이 없으면 `offers` 생략.
- 목록: `ItemList`, 빵부스러기: `BreadcrumbList`, 홈: `WebSite` + `SearchAction`.
- 구조화 데이터의 가격·시각은 화면 표시값과 같아야 한다(다르면 표시광고 위험).

## URL
- 세트: `/sets/{세트번호}-{slug}` (예 `/sets/10305-lion-knights-castle`). 번호만 맞으면 slug 가 달라도 301 로 정규화.
- 테마 `/themes/{slug}`, 단종 캘린더 `/retiring`, 게시판 `/board/{sale|qna|free}/{id}`.
- 소문자·하이픈. 쿼리스트링은 필터용이며 canonical 에서 뺀다.

## 사이트맵·로봇
- `app/sitemap.ts`: 세트·테마·게시글(최근 1년). 5만 URL 넘으면 분할. `lastModified` = 실제 변경 시각.
- `app/robots.ts`: `/api`, `/admin`, 로그인 전용 경로 disallow. 네이버 서치어드바이저·구글 서치콘솔 등록.

## 성능 (Core Web Vitals)
- LCP 2.5s · INP 200ms · CLS 0.1 이내. 이미지 `next/image` + 크기 지정, 폰트는 `design-system/fonts.css`(Pretendard 는 쓰인 글자만 받는 dynamic subset, `display: swap`). `next/font` 는 2MB 파일 하나를 통째로 받게 돼서 쓰지 않는다.
- 첫 화면에 필요한 데이터만 서버에서, 나머지는 스트리밍(`streaming-ssr.md`).

## 한국어
- `<html lang="ko">`. 제목·설명에 사람들이 검색하는 말을 쓴다: "단종", "최저가", "가격", 세트 번호.
