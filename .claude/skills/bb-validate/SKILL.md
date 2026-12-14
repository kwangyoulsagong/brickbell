---
name: bb-validate
description: 'Phase 3: BrickBell 정적·런타임 검증을 돌리고 체크리스트(reports/checklists/BB-n.md)를 만든다'
when_to_use: '구현을 마친 뒤 검증할 때.'
argument-hint: <BB-번호> [db|api|web|ds|infra]
effort: low
---

# Phase 3: Validate

대상: $ARGUMENTS. 이번에 바뀐 레이어에 해당하는 단계만 돌리고, 건너뛴 단계는 ⏭️ + 사유를 남긴다.

## 정적
| 바뀐 곳 | 명령 |
|---|---|
| web | `pnpm --filter web typecheck` · `lint` · `pnpm relay` · `build` |
| ds | `pnpm --filter design-system typecheck` · `lint` · `test` · `build-storybook` |
| api | `cd apps/api && uv run ruff check . && uv run ruff format --check . && uv run mypy . && uv run python manage.py test` |
| db | `uv run python manage.py makemigrations --check --dry-run` · `sqlmigrate` 로 잠금 위험 확인 · 빈 DB 전체 적용 → 마지막 되돌리기 → 재적용 |

## 레이어 검사
- web: `bash .claude/hooks/fsd-layer-check.sh --scan apps/web/src` (상향·cross-slice 0건)
- api: `bash .claude/hooks/ddd-layer-check.sh --scan apps/api/contexts` (domain 의 프레임워크 import 0건)
- 필요하면 `fsd-reviewer` · `ddd-reviewer` 에이전트로 변경 파일만 검사.

## 런타임 (해당할 때 필수)
- web UI 변경: dev 서버에서 스펙의 상태(로딩·빈 화면·에러·로그인 전·성공)를 실제로 띄워 본다. 모바일 390px · 다크 모드. `web.md` 치수 표의 px 를 `getBoundingClientRect` 로 재서 스펙 값 · 실측 값을 나란히 적는다(오차 1px).
- 스트리밍: 셸이 먼저, Suspense 영역이 나중에 오는지. 하이드레이션 경고 0.
- api mutation: 같은 요청 동시 2회 → 결과 1건. resolver 쿼리 수 단언 통과.
- 락·호출 제한: 쿨다운 중 재요청이 막히는지, 토큰 버킷이 시간당 8회를 넘지 않는지.
- 0 을 기대하는 검증은 0 이 아닌 상태를 먼저 한 번 관측한다(계측기가 살아 있는지).

## 법 확인
`legal.md` 관련 § 의 문구·표시가 화면에 원문 그대로 있는지(제휴 문구 위치, "실시간 아님", (광고) 표기 등).

## 완료 조건
루트 `README.md` 의 AC 를 하나씩(레이어를 주면 그 레이어가 맡은 AC 만) 실제로 해 보고 근거(테스트 이름·실측 값·화면)를 남긴다. 해 보지 않은 AC 는 ✅ 로 적지 않는다.

## 보고
```
## Validation Report — BB-n
| Check | Status | Details |
|---|---|---|
| 완료 조건 (AC) | ✅/❌ | 통과/전체, 실패한 번호 |
| Typecheck / Lint / Build | ✅/❌/⏭️ | |
| Relay compile / Schema diff | ✅/❌/⏭️ | |
| Layer rules (FSD/DDD) | ✅/❌ | 위반 수 |
| Tests | ✅/❌ | 통과/전체 |
| Migration round-trip | ✅/❌/⏭️ | |
| Runtime — UI states | ✅/❌/⏭️ | 확인한 상태와 실측 px |
| Runtime — concurrency | ✅/❌/⏭️ | 동시 2회 결과 |
| Legal | ✅/❌/⏭️ | 확인한 § |
```

## 체크리스트 저장
실패가 있어도 `requirements/reports/checklists/BB-n.md` 를 쓴다. ❌ 가 남아 있으면 `/bb-deliver` 로 넘어가지 않는다:
```markdown
---
id: BB-n
title: {스펙 제목}
validated: YYYY-MM-DD
---
## Checklist
| AC | 완료 조건 | 구현 위치 | 근거 | 상태 |
|---|---|---|---|---|
## 결정 (스펙 밖)
## 실측
```
AC 하나 = 행 하나. 실측 수치와 재현 절차를 남긴다.
