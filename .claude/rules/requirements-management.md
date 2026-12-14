# 요구사항 관리 (SDD)

> 적용 범위: 저장소 전역. 스펙 없이 코드부터 쓰지 않는다(예외: 아래 "작은 손질").

## 디렉터리 — 기능 폴더 > 요구사항 폴더 > 레이어 파일

```
requirements/
├── features/
│   └── wishlist/                      # 기능 폴더 (영어 kebab)
│       ├── BB-12-save-and-list/       # 이번 요구사항 폴더: BB-{번호}-{영어 kebab}
│       │   ├── README.md              # 루트 — 요구사항 · 완료 조건 · 상태
│       │   ├── web.md                 # 화면
│       │   ├── api.md                 # 도메인 · 스키마
│       │   └── db.md                  # 테이블 · 마이그레이션
│       └── BB-20-gift-link/           # 다음 요구사항은 옆에 쌓는다
├── reports/{checklists,retrospects}/BB-{번호}.md
├── templates/{README,web,api,db,ds,infra}.md
└── examples/wishlist/                 # 견본 — 이 모양과 말투로 쓴다
```

- 레이어 파일은 **필요한 것만** 만든다. 화면 문구만 바꾸면 `README.md` 와 `web.md` 뿐이다.
- 기반 작업(스캐폴딩 · CI · 배포)은 `features/platform/`, 공용 컴포넌트는 `features/design-system/` 아래에 둔다.
- 폴더를 상태에 따라 옮기지 않는다. 상태는 루트 `README.md` 의 `status` 에 적는다. 링크가 깨지지 않는다.

## 무엇에 스펙을 쓰나

| 일 | `type` | 만드는 파일 | 기준 |
|---|---|---|---|
| 기능 | `feature` | 루트 + `db` · `api` · `web` 중 필요한 것 | 사용자가 보거나 쓰는 것이 바뀐다 |
| 버그 | `bug` | 루트 + 고칠 레이어 | 스펙과 다르게 동작한다. 그 기능 폴더 안에 둔다 |
| 기반 | `infra` | 루트 + `infra` | 스캐폴딩, CI, 배포, 큰 의존성 교체 |
| 디자인 시스템 | `ds` | 루트 + `ds` | 공용 컴포넌트를 만들거나 바꾼다 |
| 작은 손질 | — | **없음** | 화면·동작·스키마·데이터가 그대로다: 오타, 문서, 훅, 설정. 작업 ID 없이 `chore`·`docs` 로 커밋 |

애매하면 스펙을 쓴다. 작은 손질로 시작했는데 동작이 바뀌면 멈추고 스펙을 쓴다.

## 작업 ID

- `BB-{숫자}` 하나만 쓴다. 레이어를 가리킬 때는 `BB-12 web` 처럼 쓴다.
- 커밋 끝 `(BB-12)`(작은 손질은 뺀다), 브랜치 `feat/bb-12-…`, 폴더 `BB-12-…`. 번호는 모든 기능 폴더를 통틀어 하나씩 올린다.
- 숫자만 쓰지 않는다 — `#PR번호` 와 섞인다.

## 루트 README.md

```yaml
---
id: BB-12                     # 폴더 번호와 같게
title: 관심 세트 담기와 모아 보기
type: feature                 # feature | bug | infra | ds
status: to-do                 # to-do | in-progress | done
priority: high                # high | medium | low
related: [BB-10]              # 먼저 끝나야 하거나 이어지는 요구사항 (선택)
created: 2026-12-09           # 최초 1회, 바꾸지 않는다
revised: 2026-12-10           # Changelog 를 쓸 때만
---
```

절: 왜 만드나 · 요구사항 · 어떻게 움직이나 · 나눠서 하기 · 완료 조건 · 이번에 안 하는 것

- **처음 보는 사람이 3분 안에 읽을 수 있게 쓴다.** `R-1` · `AC-1` 같은 번호표를 붙이지 않는다.
- **요구사항과 완료 조건은 루트에만 쓴다.** 레이어 파일은 루트로 가는 링크만 둔다.
- 완료 조건은 체크 목록이다. 화면 · 서버 · 데이터로 묶어서 누가 무엇을 확인할지 바로 보이게 한다.
- 요구사항마다 그것을 확인하는 완료 조건이 하나 이상 있다.
- "나눠서 하기" 표의 상태를 레이어마다 따로 관리한다. 전부 done 이고 완료 조건이 모두 체크돼야 루트 `status` 가 done 이다.
- 완료 조건이 15개를 넘으면 요구사항 폴더를 나눈다.

## 레이어 파일

| 파일 | 절 (이 순서, 이 이름) |
|---|---|
| `web.md` | Layout Explanation(UI 정의) · Feature Description(기능 정의) · API Specs(API 정의) · API Integration(API 통합) |
| `api.md` | Domain Explanation(도메인 정의) · Feature Description(기능 정의) · API Specs(스키마 정의) · Integration(DB·외부 연동) |
| `db.md` | Table Explanation(테이블 정의) · Feature Description(데이터 규칙 정의) · Migration Specs(마이그레이션 정의) · Integration(사용처·락) |
| `ds.md` | Layout Explanation(모양 정의) · Feature Description(변형·상태 정의) · Token Specs(토큰 정의) · Story Integration(스토리) |
| `infra.md` | Structure(끝났을 때 모습) · Choices(고른 것) · Steps(순서) · Rollback · Secrets(되돌리기 · 비밀값) |

- 같은 내용을 두 파일에 쓰지 않는다. 스키마의 원본은 `api.md`, 컬럼의 원본은 `db.md` 다. `web.md` 는 쓰는 필드만 적는다.
- 해당 없는 절은 지우지 말고 `해당 없음 — {이유}` 한 줄을 남긴다.
- 하는 순서는 db → api → web. 레이어 하나씩 따로 구현하고 검증할 수 있다.

## 설계 원칙

자세한 쓰는 법은 `writing-style.md` §스펙 쓰는 법.

- **그림은 Mermaid 로만.** 루트의 "어떻게 움직이나"에 `flowchart LR` 하나를 둔다. 구역은 `subgraph`, 저장소는 원통, 이름은 큰따옴표로 감싼다. 상자는 10개 안쪽, 선이 덜 엇갈리게 흐르는 순서대로 적는다. 로고 아이콘은 GitHub 이 못 그려서 쓰지 않는다.
- **문자로 상자를 그리지 않는다.** 한글이 섞이면 줄이 깨진다. 화면 배치는 번호 목록과 표로 쓴다.
- **px 는 잰다.** `docs/web.html` · `docs/mobile.html` 을 브라우저로 띄워 `getBoundingClientRect` 로 읽는다. 시안에 없으면 `design.md` 토큰으로 정하고 "시안에 없음"이라고 쓴다.
- **시안을 그대로 베끼지 않는다.** 여백 빠짐, 대비 부족, 44px 미만 터치 영역은 고치고 "시안과 다르게 한 것" 표에 이유를 쓴다.
- **고른 것과 버린 것을 같이 쓴다.**
- **완료 조건은 해 보고 말할 수 있게.** 됐다 · 안 됐다가 갈리는 문장만 쓴다. "빠르다" 말고 "390px 에서 옆으로 밀리지 않는다".
- 본문은 **항상 지금 기준 최신**만 둔다. 이력은 **루트** 맨 아래 Changelog 에 모은다.
- 구현 코드와 파일 경로를 넣지 않는다. 그건 `/bb-plan` 의 계획이 정한다.
- 확인하지 않은 사실은 단정하지 않는다. 근거가 있으면 날짜와 함께(`2026-12-08 dev 실응답`).
- 법적 판단이 걸리면 `legal.md` § 번호를 적는다.

## Changelog — in-progress·done 에서 바뀔 때만

```markdown
## Changelog

- **2026-12-10**: 목표가 알림 발송을 신청 1건당 1회로 바꿈
  - 사유: 정보통신망법 50조 — 반복 발송은 광고성으로 본다 (legal.md §6)
  - 연관 커밋: `a1b2c3d`
  - 영향: apps/api/alerting/application/send_alert.py
```

최신이 위. 사유가 없는 항목은 쓰지 않는다. to-do 상태의 수정은 Changelog 불필요.

## 파이프라인 연동

| 단계 | 스펙 처리 |
|---|---|
| `/bb-plan` | 루트(요구사항 · 완료 조건)를 쓰고 **승인 ①** → 레이어 파일과 계획을 쓰고 **승인 ②** |
| `/bb-orchestrate BB-n [레이어]` | 루트 `status` 와 그 레이어를 in-progress 로. 본문이 바뀌면 Changelog 초안 |
| `/bb-validate BB-n [레이어]` | 그 묶음의 완료 조건을 하나씩 확인해 `reports/checklists/BB-{n}.md` 생성·갱신 |
| `/bb-deliver BB-n [레이어]` | 통과한 완료 조건에 체크, 그 레이어를 done 으로 → 커밋. 전부 끝나면 루트 `status` 도 done |

## 금지

- 번호표(`R-1`, `AC-1`), 문자로 그린 상자·화살표 그림
- 레이어 파일에 요구사항·완료 조건 본문 쓰기, 두 파일에 같은 내용, 본문 취소선, "삭제됨" 주석, `created` 수정, 사유 없는 Changelog
- 재지 않은 px, 이유 없이 시안과 다른 값
- 스펙에 없는 기능을 구현에서 몰래 추가 — 스펙을 먼저 고친다
