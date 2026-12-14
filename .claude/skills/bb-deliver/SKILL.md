---
name: bb-deliver
description: 'Phase 4: 문서·스펙 정리, 끝난 레이어와 요구사항을 done 으로 표시하고 BrickBell 규칙대로 커밋한다'
when_to_use: '/bb-validate 가 전부 통과한 뒤.'
argument-hint: <BB-번호> [db|api|web|ds|infra]
effort: low
---

# Phase 4: Deliver

## 현재 상태
!`git status --short 2>/dev/null | head -40`
!`git diff --stat 2>/dev/null | tail -5`

대상: $ARGUMENTS

## 1. 문서
- `CLAUDE.md`: 워크스페이스·명령이 바뀌었으면 갱신. 바뀐 게 없으면 "확인함, 갱신 불필요"를 보고에 적는다.
- `architecture.md`: 새 context·패키지·외부 연동·렌더링 방식 변경이면 표·그림 갱신.
- 시점에 매인 기록(시행착오·티켓 이력)은 CLAUDE.md 가 아니라 `reports/retrospects/BB-n.md` 로.

## 2. 스펙
- 본문이 바뀌었으면 루트 `README.md` 에 `## Changelog`(사유·커밋·영향) + `revised` 갱신.
- 통과한 완료 조건을 루트에서 `[x]` 로 바꾼다. 그 묶음에 ❌ 가 없으면 "나눠서 하기" 표의 그 레이어를 done 으로.
- 모든 레이어가 done 이고 모든 완료 조건이 `[x]` 일 때만 루트 `status: done`. 폴더는 옮기지 않는다.

## 3. 스키마·생성물
- 서버 스키마가 바뀌었으면 `packages/graphql-schema/schema.graphql` 과 Relay `__generated__` 가 함께 스테이징됐는지.
- 마이그레이션 파일이 빠지지 않았는지.

## 4. 커밋
- 관련 파일만 `git add`. `.env*`·비밀·개인정보 제외(공개 레포).
- 메시지: `type: 한국어 동사구 (BB-n)` — 괄호 scope 없음, 본문 각 줄 100자 이하, 무엇을 왜.
- 검증 미통과·미충족이 있으면 커밋하지 않고 보고한다.
- **push 는 하지 않는다** — 사용자 확인 후.

## 5. 보고
```
## Changes — BB-n
### Added / Modified / Migrations / Schema
### 문서: CLAUDE.md (갱신|확인함) · architecture.md (갱신|해당 없음)
### 커밋: <hash> <message>
```
