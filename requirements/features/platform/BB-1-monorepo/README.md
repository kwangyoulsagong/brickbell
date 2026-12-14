---
id: BB-1
title: 모노레포 스캐폴딩
type: infra
status: done
priority: high
related: []
created: 2026-12-14
revised: 2026-12-14
---

## 왜 만드나

지금 저장소에는 규칙과 시안만 있고 실행되는 코드가 없다. `pnpm dev` 도 `pnpm test` 도 돌지 않는다.
웹 · 서버 · 디자인 시스템의 빈 뼈대를 세우고, 서버의 스키마가 웹까지 이어지는 것을 한 번 확인한다.
다음 작업부터는 기능만 생각하면 되게 한다.

## 요구사항

- 개발자는 저장소를 받아 명령 세 개 안에 웹 · 서버 · 스토리북을 띄울 수 있다.
- 서버 스키마를 고치면 명령 두 개로 웹의 타입까지 따라온다.
- 레이어 규칙을 어기거나 타입이 틀린 코드는 커밋 전에 명령으로 잡힌다.
- 화면은 시멘틱 토큰 색과 다크 모드로 그려진다.
- 첫 화면부터 LEGO 상표 고지가 있고, 패키지 이름과 화면 어디에도 `LEGO` 를 서비스 이름처럼 쓰지 않는다 (legal.md §1).
- 비밀 키나 비밀번호가 공개 저장소에 올라가지 않는다.

## 어떻게 움직이나

```mermaid
flowchart LR
  user(["브라우저"])
  ds["design-system<br/>공용 컴포넌트"]

  subgraph apps["apps"]
    web["web<br/>Next.js"]
    api["api<br/>Django"]
    worker["worker<br/>Celery"]
  end

  subgraph local["pnpm dev 가 같이 켜고 끈다"]
    pg[("PostgreSQL")]
    redis[("Redis")]
  end

  user --> web
  ds --> web
  web -->|"GraphQL"| api
  api --> pg
  api --> redis
  redis --> worker
```

| 위치 | 무엇 |
|---|---|
| `apps/web` | 웹 화면. Next.js |
| `apps/api` | 서버. Django + Strawberry |
| `packages/design-system` | 버튼 같은 공용 컴포넌트와 토큰. 스토리북으로 본다 |
| `packages/graphql-schema` | 서버가 내보낸 스키마 파일. 웹은 이 파일로 타입을 만든다 |
| `packages/config` | 타입스크립트 · 린트 · 포맷 설정 |
| `Brewfile` | PostgreSQL 과 Redis 를 맥에 설치한다 |
| `.data` | 이 프로젝트만 쓰는 DB 파일. git 에 넣지 않는다 |

1. 서버가 스키마를 `packages/graphql-schema` 로 내보낸다.
2. 웹이 그 파일을 읽어 타입을 만든다.
3. 브라우저가 웹을 열면 웹이 서버에 묻고 답을 그린다.

이렇게 정한 이유도 적어 둔다.

- 연결을 확인하는 용도로 `health` 쿼리 하나만 둔다. 첫 화면이 이 값을 받아 "서버와 연결됐어요"를 보여준다. 이게 보이면 서버 → 스키마 → Relay → 화면이 전부 이어진 것이다.
- **Docker 는 쓰지 않는다.** 맥에서는 가상머신이 계속 떠 있어 배터리를 많이 쓴다. PostgreSQL 과 Redis 를 Homebrew 로 설치하고, 버전은 `Brewfile` 에 적어 맞춘다.
- PostgreSQL 과 Redis 는 **개발할 때만 켠다.** `pnpm dev` 가 같이 켜고, 끄면 같이 꺼진다. 맥을 켤 때 자동으로 뜨게 하지 않는다.
- PostgreSQL 은 18 을 5433 포트로 띄운다. 개발자 맥에서 14 가 이미 5432 를 쓰고 있다(2026-12-14 확인). 14 와 그 안의 데이터는 건드리지 않는다. Redis 는 6380 으로 띄운다.
- Celery 는 워커가 뜨는 것까지만 본다. 주기 작업은 가격 수집을 만들 때 넣는다.
- context 8개의 빈 폴더를 미리 만들지 않는다. 쓰지 않는 폴더는 기능이 생길 때 만든다.

## 나눠서 하기

| 순서 | 파일 | 하는 일 | 상태 |
|---|---|---|---|
| 1 | [infra.md](infra.md) | 폴더 · 버전 · 설정 · 순서 | done |

## 완료 조건

**실행**
- [x] 새로 받은 폴더에서 `brew bundle`, `pnpm install`, `pnpm dev` 를 차례로 실행하면 웹 · 서버 · 스토리북이 뜬다.
- [x] `pnpm dev` 를 끄면 이 프로젝트의 PostgreSQL 과 Redis 도 꺼진다. 원래 돌던 PostgreSQL 14 는 그대로 돈다.
- [x] 첫 화면에 "서버와 연결됐어요"가 보인다. 서버를 끄면 해요체 에러 문구가 보인다.
- [x] 서버에 필드를 하나 더하고 `pnpm schema:pull`, `pnpm relay` 를 실행하면 웹에서 그 필드를 타입과 함께 쓸 수 있다.

**검사**
- [x] `pnpm lint`, `pnpm typecheck`, `pnpm test`, `pnpm build` 가 모두 통과한다. 서버 검사도 여기에 포함된다.
- [x] 일부러 넣은 레이어 위반이 검사에서 잡힌다. 확인한 뒤 지운다.

**화면**
- [x] 스토리북에 토큰 페이지와 버튼이 있고, 라이트와 다크에서 `design.md` 의 색으로 보인다.
- [x] 첫 화면 맨 아래에 `legal.md` §1 의 상표 고지가 원문 그대로 있다.

**보안**
- [x] `.env.example` 에는 이름만 있고 `.env` 는 git 이 무시한다. 커밋 기록에 비밀 키나 비밀번호가 없다.

## 이번에 안 하는 것

- GitHub Actions — 여기서 만든 명령을 그대로 부르면 된다. 나중에 따로 한다.
- 배포와 도메인 — 첫 공개 전에 한다. 호스팅을 고르면 처리방침의 해외 위탁 항목도 같이 정해야 한다 (legal.md §7).
- 로그인 · 회원 — 계정 기능에서 한다. 다만 Django 사용자 모델은 나중에 바꾸기 어려우니 빈 `accounts.User` 만 지금 만든다.

## Changelog

- **2026-12-14**: GitHub Actions 를 BB-2 에서 하지 않고 뒤로 미룸
  - 사유: 관심 세트·가격·단종이 모두 세트 데이터에 기대므로 카탈로그(BB-2)를 먼저 한다
