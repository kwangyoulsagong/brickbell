# 아키텍처

> 적용 범위: 저장소 전역. 경계를 넘는 변경(새 패키지, 새 bounded context, 데이터 흐름 변경)은 이 문서를 먼저 고친다.

## 한 장 요약

```
브라우저 ──► apps/web (Next.js App Router, FSD)
              │  RSC: 서버에서 Relay 쿼리 실행 → HTML 스트리밍
              │  Client: Relay store 하이드레이션 → fragment 구독
              ▼  POST /graphql (persisted query id)
           apps/api (Django + Strawberry, DDD)
              ├─ interfaces/graphql   ← 스키마 = 계약
              ├─ application          ← 유스케이스
              ├─ domain               ← 규칙 (프레임워크 없음)
              └─ infrastructure       ← ORM · 외부 API · Redis
                    │            │
              PostgreSQL       Redis ◄── Celery worker + beat (카탈로그 동기화, 알림)
                                          └─► Rebrickable CSV
관리자: Django admin (/admin) — 단종 날짜 입력, 실측 치수 승인, 신고 처리
```

## 경계 규칙

| 경계 | 규칙 |
|---|---|
| web ↔ api | **GraphQL 하나뿐.** REST 엔드포인트를 따로 만들지 않는다(예외: `/healthz`, 웹훅). 계약은 `packages/graphql-schema/schema.graphql` |
| 스키마 소유 | 서버가 소유한다(code-first). 프론트는 `pnpm schema:pull` 로 받기만 한다. 스키마 파일을 손으로 고치지 않는다 |
| web 내부 | FSD 레이어 방향만 허용 — `fe-fsd.md` |
| api 내부 | DDD 레이어 방향만 허용 — `server-ddd.md` |
| design-system | 도메인을 모른다. GraphQL·Relay·Next 를 import 하지 않는다 |
| 외부 데이터 | 모두 `infrastructure` 의 어댑터를 거친다. 크롤링 금지 — `legal.md`. 예외: 피겨와 브릭의 부품 모양(LDraw), 테마별 부품 목록(Rebrickable CSV)은 개발자가 받은 파일을 `apps/web/scripts` 의 명령으로 바꿔 결과만 커밋한다. 서버가 쓰지 않는 파일이다 |
| 배치 | Celery 태스크는 application 유스케이스를 부르기만 한다. 태스크 안에 규칙을 쓰지 않는다 |

## bounded context (apps/api)

| context | 책임 | 대표 집합 |
|---|---|---|
| `catalog` | 세트·테마·부품·실측 치수 | `LegoSet`, `Theme`, `DimensionReport` |
| `retirement` | 단종 예정 표시·확인 이력 | `RetirementNotice` |
| `wishlist` | 관심 세트 | `Wish` |
| `alerting` | 알림 구독·발송·수신 동의 | `AlertSubscription`, `Delivery`, `MarketingConsent` |
| `community` | 게시판·댓글·세트 댓글·세일 제보·신고 | `Post`, `Comment`, `DealReport`, `Report` |
| `display` | 진열장·LED 매칭 | `Cabinet`, `LedKit` |
| `accounts` | 회원·소셜 로그인·연령 확인 | `User` |

context 사이는 **ID 로만** 참조한다(다른 context 의 ORM 모델을 FK 로 잡지 않는다 — 예외는 `accounts.User`). 다른 context 의 데이터가 필요하면 그 context 의 application 서비스를 부른다.

## 렌더링 전략 (apps/web)

| 화면 | 방식 | 이유 |
|---|---|---|
| 세트 상세 · 단종 캘린더 | RSC + 스트리밍 + ISR(revalidate 1h) | SEO, 첫 화면 속도 |
| 첫 화면 | 요청마다 RSC | 오늘의 주제가 한국 날짜로 바뀐다 |
| 카탈로그 첫 화면 · 테마 목록 | 요청마다 RSC + 서버 응답 캐시 1h | 정렬과 하위 테마가 주소의 `?sort` · `?sub` 에 있고, 빌드할 때 서버가 꺼져 있어 미리 만들어 둘 수 없다 |
| 댓글 · 세일 제보 | 서버 컴포넌트 + `<Suspense>` 로 늦게 스트리밍 | 세트 정보보다 덜 급하다 |
| 관심 세트 · 알림 설정 · 글쓰기 | 클라이언트(Relay) | 로그인 사용자 전용 |
| 내 피겨 만들기 · 3D 브릭 쌓기 · 진열장 계산기 | 클라이언트 전용. 제목과 오늘의 주제만 서버가 그린다 | 서버 데이터 거의 없음 |

## 변경할 때

새 context·패키지·외부 연동을 추가하면 이 문서의 표와 그림을 같은 커밋에서 고친다. 바뀐 이유는 스펙 Changelog 에 남긴다.
