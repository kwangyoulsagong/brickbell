---
name: bb-plan
description: 'Phase 1: 요구사항 폴더(BB-n)의 루트와 web·api·db 설계를 쓰고 승인받아 구현 계획을 세운다'
when_to_use: 'BrickBell 에서 새 작업을 시작할 때. 작업 번호(BB-12) 또는 자유 텍스트를 받는다. 폴더가 없으면 템플릿으로 만든다.'
argument-hint: <BB-번호 | 자유 텍스트>
---

# Phase 1: Plan

## 현재 상태
### 기능 폴더와 요구사항
!`ls -d requirements/features/*/BB-* 2>/dev/null || echo "(비어 있음)"`
### 상태
!`grep -rH "^status:" requirements/features --include=README.md 2>/dev/null || echo "(없음)"`
### 워크스페이스
!`ls -d apps/* packages/* 2>/dev/null || echo "(아직 스캐폴딩 전)"`

**인자**: $ARGUMENTS

## 1. 요구사항 폴더 정하기

1. `BB-n` 이면 `requirements/features/*/BB-n-*/` 의 파일을 모두 읽고 이어서 한다.
2. 자유 텍스트면 새로 만든다. 작은 손질(`requirements-management.md` 표)이면 스펙이 필요 없다고 알리고 끝낸다.
   - 맞는 기능 폴더가 있으면 그 안에, 없으면 기능 폴더부터 만든다.
   - 번호는 모든 기능 폴더에서 가장 큰 번호 + 1. 폴더 이름은 `BB-{번호}-{영어 kebab}`.

### 1-1. 루트를 쓴다 — `README.md`
1. `requirements/examples/wishlist/`(견본 전체), `writing-style.md` §스펙 쓰는 법, `docs/blueprint.html` 의 해당 기능, `legal.md` 를 읽는다.
2. 왜 · 요구사항 · 어떻게 움직이나 · 나눠서 하기 · 완료 조건 · 안 하는 것을 쓴다. 번호표(R-1, AC-1)는 쓰지 않는다. 구조 그림은 Mermaid 로 그린다.
3. **승인 ①** — 요구사항, 구조 그림, 완료 조건, 질문을 보여주고 **멈춘다.**

### 1-2. 레이어 파일을 쓴다 — 필요한 것만, db → api → web
- `web.md`: `docs/web.html`(1280px)과 `docs/mobile.html`(390px)을 브라우저로 띄워 `getBoundingClientRect` · `getComputedStyle` 로 잰다. 스크린샷도 눈으로 본다. 브라우저를 못 쓰면 CSS 에서 읽고 "실측 아님"이라고 적는다.
- 시안의 흠을 찾는다 — 4px 그리드, 글자 크기 토큰, 대비 4.5:1, 터치 44px, 긴 글자, 390px 줄바꿈. 고친 것은 "시안과 다르게 한 것"에 이유와 함께.
- 쓰다가 요구사항이나 완료 조건이 바뀌면 루트를 고치고 무엇이 바뀌었는지 알린다.

## 2. 스펙 점검 (구현 전에 막을 것)

- 요구사항마다 확인하는 완료 조건이 있는가. 두 파일에 같은 내용이 없는가.
- 처음 보는 사람이 루트만 읽고 무엇을 만드는지 아는가.
- `web.md` 배치가 순서대로 적혔고 간격이 px 인가. 모바일에서 달라지는 것이 있는가.
- px 가 잰 값이거나 토큰인가. 색이 시멘틱 토큰인가. 화면 상태가 다 있는가.
- 동작마다 실패했을 때가 있는가. 완료 조건이 됐다 · 안 됐다로 갈리는가.
- `legal.md` "빼기로 한 것"에 걸리지 않는가. 사진·세일 제보·알림·업로드면 § 번호가 적혔는가.
- `related` 요구사항이 먼저 끝나야 하는데 안 끝났으면 그것부터 하자고 제안한다.
- 모호하면 계획을 세우지 말고 질문 목록을 낸다.

건드리는 레이어의 규칙을 읽는다:
- web: `fe-fsd` · `graphql` · `design` · `microinteraction` · `seo` · `streaming-ssr`
- api: `server-ddd` · `graphql` · `transaction` · `lock` · `concurrency`
- db: `server-db` · `migration` · `lock`
- ds: `design` · `ui-component` · `storybook`
- 공통: `architecture` · `legal` · `clean-code`

## 3. 계획 출력

```
## Implementation Plan — BB-n

### 작업
- [ ] [{레이어}] 작업 — 파일 경로 — small/medium/large
### 순서 (ds → db → api → web, 필요한 것만)
- web: shared → entities → features → widgets → views → app
- api: domain → application → infrastructure → interfaces
- db: 마이그레이션 순서(Expand → Migrate → Contract)
- ds: tokens → component → stories → tests
### 경계 확인
- import 방향 위반 여부, 새 context·패키지 여부(있으면 architecture.md 갱신 작업 추가)
### 트랜잭션·락·동시성 (api·db)
- 경계 / 락 방식 / 멱등 키
### 리스크
- 기술 · 법 · 성능
### 검증 계획
- /bb-validate 에서 볼 것 (상태별 화면, 쿼리 수, 동시 요청, 마이그레이션 왕복)
```

## 4. 마무리
- **승인 ②** — 계획을 보여주고 멈춘다. 레이어 파일에서 사용자가 바꿀 만한 것도 함께 보여준다. 승인되면 `/bb-orchestrate BB-n`.
- 완료 조건마다 그것을 채우는 작업이 있는지 확인한다.
