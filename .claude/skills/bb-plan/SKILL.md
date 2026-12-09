---
name: bb-plan
description: 'Phase 1: 스펙(BB-n)을 읽고 scope(web·api·db·ds)에 맞는 구현 계획을 세운다'
when_to_use: 'BrickBell 에서 새 작업을 시작할 때. 스펙 파일명(BB-12) 또는 자유 텍스트를 받는다. 스펙이 없으면 템플릿으로 스펙부터 만든다.'
argument-hint: <BB-번호 | 자유 텍스트>
---

# Phase 1: Plan

## 현재 상태
### in-progress
!`ls requirements/specs/in-progress 2>/dev/null | grep -v .gitkeep || echo "(비어 있음)"`
### to-do
!`ls requirements/specs/to-do 2>/dev/null | grep -v .gitkeep || echo "(비어 있음)"`
### 워크스페이스
!`ls -d apps/* packages/* 2>/dev/null || echo "(아직 스캐폴딩 전)"`

**인자**: $ARGUMENTS

## 1. 스펙 정하기
1. `BB-n` 이면 `requirements/specs/{in-progress,to-do}/BB-n.md` 를 읽는다.
2. 자유 텍스트면 **스펙부터 쓴다** — scope 를 하나 고르고 `requirements/templates/{scope}.md` 로 `to-do/BB-{다음 번호}.md` 를 만든다. 여러 scope 가 필요하면 scope 마다 따로 만들고 `related` 로 잇는다(db → api → web 순).
3. 스펙의 frontmatter `scope` 를 읽고 그에 맞는 규칙을 먼저 읽는다:
   - web: `fe-fsd` · `graphql` · `design` · `microinteraction` · `seo` · `streaming-ssr`
   - api: `server-ddd` · `graphql` · `transaction` · `lock` · `concurrency`
   - db: `server-db` · `migration` · `lock`
   - ds: `design` · `ui-component` · `storybook`
   - 공통: `architecture` · `legal` · `clean-code` · `writing-style`

## 2. 스펙 점검 (구현 전에 막을 것)
- 섹션이 템플릿 이름·순서 그대로인가. 빈 섹션은 `해당 없음 — 이유` 가 있는가.
- web 의 Layout Explanation 에 방향·간격·여백·색(시멘틱 토큰)·글자 수치가 있는가. 상태(로딩·빈·에러·비활성)가 있는가.
- 법 항목: `legal.md` "빼기로 한 것" 에 걸리지 않는가. 가격·제휴·알림·업로드면 § 번호가 적혔는가.
- related 스펙(api·db)이 먼저 done 인가. 아니면 그것부터 하자고 제안한다.
- 모호하면 구현하지 말고 질문 목록을 낸다.

## 3. 계획 출력

```
## Implementation Plan — BB-n ({scope})

### 작업
- [ ] [{레이어}] 작업 — 파일 경로 — small/medium/large
### 레이어 순서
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
- 스펙이 to-do 에 있으면 `git mv` 로 in-progress 로 옮긴다.
- 계획을 사용자에게 보여주고 승인 후 `/bb-orchestrate`.
