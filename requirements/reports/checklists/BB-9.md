---
id: BB-9
title: 섹션 · 단계 · 덩어리에 맞춰 나눈 설명서
validated: 2026-12-15
---

## Checklist

| 완료 조건 | 구현 위치 | 근거 | 상태 |
|---|---|---|---|
| 끊은 섹션은 끊은 대로, 빈 단계는 건너뛴다 | `make-instructions/model/plan.ts` | `plan.test.ts` "끊은 섹션은 끊은 대로 나오고 빈 단계는 건너뛴다" | ✅ |
| 떨어진 기둥 넷은 하나씩, 두 곳이 섞이지 않고, 8개 이하 | `entities/brick/lib/buildSteps.ts` | `buildSteps.test.ts` "떨어진 기둥 넷은 하나씩 꼭대기까지 쌓인다", "한 단계는 8개를 넘지 않고…". 브라우저 1부 3~7장에서 기둥이 하나씩 올라간다 | ✅ |
| 덩어리 단계가 먼저, 이름과 섹션 개수, 1 부터 | `plan.ts` | `plan.test.ts` "덩어리의 단계가 쓰는 단계보다 먼저 나오고…". 화면 "벽 ×2", 번호 1 | ✅ |
| 12개 이하는 작은 창, 큰 것은 따로 단계 | `plan.ts` · `ui/CalloutBox.tsx` | 창문(1개)은 작은 창 "×4", 벽은 따로 단계. 테스트 `callout` 확인 | ✅ |
| 끼우는 덩어리가 가려지지 않고 화살표가 있다 | `model/instructions.ts` · `lib/overlay.ts` | 2부 1·2단계 화면과 PDF 4·5쪽에 윤곽과 위에서 오는 화살표. `layout.test.ts` "위에서 끼우는 덩어리는 화살표가 위에서 아래로 온다" | ✅ |
| 섹션마다 표지, 다음 장에 부품표 | `plan.ts` · `lib/drawPages.ts` | `plan.test.ts` "섹션마다 표지와 부품표가 단계 앞에 온다". PDF 1·2쪽 | ✅ |
| 섹션 부품표 합 = 전체 브릭 수 | `plan.ts` | `plan.test.ts` 두 섹션 4 + 3 = 7 = 작품 전체. 화면 1부 13 + 2부 6 = 전체 19 | ✅ |
| 섹션 하나 PDF 에 그 섹션의 덩어리가 있다 | `lib/drawPages.ts` | "브릭 설명서 - 2부.pdf" 5쪽, 3쪽에 벽의 단계 | ✅ |
| 한 쪽에 서로 다른 것이 섞이지 않고, 한 단계뿐인 곳끼리는 같이 담는다 | `drawPages.ts` `packSteps` | `layout.test.ts` "한 쪽에 두 단계까지 담고…", "본체에서 단계가 하나뿐인 곳끼리는…", "덩어리 단계는 하나뿐이어도…" | ✅ |
| 닫았다 열면 새로고침 뒤에도 마지막 장 | `model/lastPage.ts` | 10 / 13 에서 닫고 새로고침 뒤 다시 열면 10 / 13 (PC · 모바일). `lastPage.test.ts` 3개 | ✅ |
| 0.5초 두 번 깜빡, 움직임 줄이기면 윤곽만 | `ui/InstructionDialog.tsx` | 누르고 40ms 뒤 그 브릭이 사라진 화면. reduce 에서 다각형 3개, 1.1초 뒤 0개 | ✅ |

## 정적 · 테스트

| Check | Status | Details |
|---|---|---|
| Typecheck / Lint / Build | ✅ | `pnpm --filter web typecheck · lint · build` 통과 |
| Relay compile | ✅ | 바뀐 쿼리 없음. `pnpm relay` 통과 |
| Layer rules (FSD) | ✅ | `fsd-layer-check.sh --scan` 위반 0 |
| Tests | ✅ | vitest 157 / 157 |
| Migration / concurrency | ⏭️ | 서버와 DB 를 건드리지 않았다 |
| Legal | ✅ | PDF 쪽마다 "부품 모양: LDraw.org (CC BY 4.0), 고쳐 씀"과 "BrickBell · LEGO Group 과 관계없는 팬 사이트" (§1 · §2). 공식 로고와 모양 없음 (§1) |

## 결정 (스펙 밖)

- 기능 테스트가 실제 부품 모양을 쓰도록 테스트 전용 공개 API `entities/brick/testing.ts` 를 두었다.
- 쓰이지 않게 된 `sceneWorlds.flatten()` 과 그 테스트를 지웠다.
- 루트 `prettier --check` 경고 9개는 main 에 원래 있던 파일이다. 이번 변경 파일은 모두 포맷돼 있다.

## 실측

2026-12-15 dev 서버(4300), chromium-1228, `getBoundingClientRect`.

| 요소 | 스펙 | 실측 |
|---|---|---|
| 단계 그림 PC · 모바일 | 600×450 · 358×268 | 600×450 · 358×269 |
| 위 줄 섹션 이름 최대 폭 PC · 모바일 | 120 · 80, 14 / 700 | 120 · 80, 14 / 700 |
| 작은 창 그림 PC · 모바일 | 200×150 · 120×90 | 200×150 · 120×90 |
| 작은 창 안쪽 · 선 | 12 · 2 | 12 · 2 (전체 폭 228 = 200 + 24 + 4) |
| PDF 고르기 줄 높이 | 48 | 48 |
| 50,000개 작품 설명서 열기 | 1초 이하(계획) | 0.75초 (49,921개, 섹션 4개) |
| 장 넘기기 | — | 5장에 180ms |

다크 모드 390px 에서 창 바탕 `rgb(16, 18, 21)`, 그림 바탕은 흰색(`surface-photo`)이라 화살표 #1A1F29 가 보인다.
재현: scratchpad 의 `check.mjs` · `pdf.mjs` · `blink.mjs` · `perf.mjs` · `measure.mjs` 가 IndexedDB 에 작품을 넣고 설명서를 연다.
