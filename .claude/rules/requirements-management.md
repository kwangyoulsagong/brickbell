# 요구사항 관리 (SDD)

> 적용 범위: 저장소 전역. 스펙 없이 코드부터 쓰지 않는다.

## 디렉터리

```
requirements/
├── specs/{to-do,in-progress,done}/BB-{번호}.md   # 스펙 원본 (상태에 따라 이동)
├── reports/checklists/BB-{번호}.md               # validate 결과 (이동 없음)
├── reports/retrospects/BB-{번호}.md              # 회고 (이동 없음)
└── templates/{web,api,db,ds}.md                   # 스펙 템플릿
```

## 작업 ID

- `BB-{숫자}` 하나만 쓴다. 파생 작업은 `BB-12-a`, `BB-12-b`.
- 커밋 끝 `(BB-12)`, 브랜치 `feat/bb-12-…`, 스펙 파일 `BB-12.md`.
- 숫자만 쓰지 않는다 — `#PR번호` 와 섞인다.

## Frontmatter

```yaml
---
id: BB-12                     # 파일명과 같게
title: 홈 > 단종 D-day 카드     # 화면(또는 도메인) 경로 > 무엇
scope: web                    # web | api | db | ds 중 하나만
related: [BB-10, BB-11]       # 같은 기능의 다른 scope 스펙 (선택)
priority: high | medium | low
labels: [단종, 홈]
created: 2026-12-09           # 최초 1회, 바꾸지 않는다
revised: 2026-12-10           # Changelog 를 쓸 때만
---
```

## 스펙은 scope 하나에 파일 하나

**한 파일에 web·api·db 를 섞지 않는다.** 같은 기능이라도 scope 마다 따로 쓰고 `related` 로 잇는다.
예: 목표가 알림 = `BB-20`(db) → `BB-21`(api) → `BB-22`(web). 구현 순서도 db → api → web.

| scope | 템플릿 | 섹션 (이 순서, 이 이름 그대로) |
|---|---|---|
| web | `templates/web.md` | Layout Explanation(UI 정의) · Feature Description(기능 정의) · API Specs(API 정의) · API Integration(API 통합) |
| api | `templates/api.md` | Domain Explanation(도메인 정의) · Feature Description(기능 정의) · API Specs(스키마 정의) · Integration(DB·외부 연동) |
| db | `templates/db.md` | Table Explanation(테이블 정의) · Feature Description(데이터 규칙 정의) · Migration Specs(마이그레이션 정의) · Integration(사용처·락) |
| ds | `templates/ds.md` | Layout Explanation(모양 정의) · Feature Description(변형·상태 정의) · Token Specs(토큰 정의) · Story Integration(스토리) |

- 맨 위에 `## Summary` 두세 줄: 지금 상태 → 바꿀 것.
- 해당 없는 섹션은 지우지 말고 `해당 없음 — {이유}` 한 줄을 남긴다.
- web 의 API Specs 는 서버 스펙을 **복사하지 않는다** — 이 화면이 쓰는 쿼리·필드만 적고 서버 스펙 번호를 링크한다.

## 본문 원칙

- **사람이 쓴 것처럼.** `writing-style.md` §스펙 쓰는 법을 따른다. 특히 Layout Explanation 은 방향·간격·여백·크기·색을 px 와 토큰으로 문장에 적는다.
- 본문은 **항상 지금 기준 최신**만 둔다. 취소선·"삭제됨" 주석을 남기지 않는다. 이력은 맨 아래 Changelog 섹션에 모은다.
- 구현 코드를 넣지 않는다(구현 위치는 체크리스트로). 계약(화면·스키마·테이블)만 적는다.
- 확인하지 않은 사실은 단정하지 않는다. 근거가 있으면 날짜와 함께(`서버 12/7 답`, `2026-12-08 dev 실응답`).
- 법적 판단이 걸리면 `legal.md` § 번호를 적는다.

## Changelog — in-progress·done 에서 바뀔 때만

```markdown
## Changelog

- **2026-12-10**: 목표가 알림 발송을 신청 1건당 1회로 바꿈
  - 사유: 정보통신망법 50조 — 반복 발송은 광고성으로 본다 (legal.md §6)
  - 연관 커밋: `a1b2c3d`
  - 영향: apps/api/alerting/application/send_alert.py, 체크리스트 #4
```

최신이 위. 사유가 없는 항목은 쓰지 않는다. to-do 상태의 수정은 Changelog 불필요.

## 파이프라인 연동

| 단계 | 스펙 처리 |
|---|---|
| `/bb-plan` | to-do → in-progress 이동 |
| `/bb-orchestrate` | 본문이 바뀌면 Changelog 초안 |
| `/bb-validate` | `reports/checklists/BB-{n}.md` 생성·갱신 |
| `/bb-deliver` | Changelog·`revised` 정합 확인 → in-progress → done (`git mv`) → 커밋 |

## 금지

- 한 파일에 여러 scope, 본문 취소선, "삭제됨" 주석, `created` 수정, 사유 없는 Changelog
- 스펙에 없는 기능을 구현에서 몰래 추가 — 스펙을 먼저 고친다
