# BrickBell (브릭벨)

브릭 팬을 위한 가격·단종 알림과 진열 도우미.

사고 싶은 세트가 단종되기 전에, 가격이 내려갈 때 종이 울립니다.

## 기능 (1차 목표 12개)

| 묶음 | 기능 |
|---|---|
| 세트 찾기 | 테마별 카탈로그(구제품 포함), 세트 상세와 세트별 댓글, 단종 D-day와 알림 |
| 가격 | 제휴 판매처 가격 비교와 새로고침 버튼, 가격 그래프와 목표가 알림, 구제품 찾기 링크 |
| 관심 세트 | 위시리스트 |
| 구매 후 | 진열장·LED 사이즈 매칭, 정품 체크리스트 |
| 커뮤니티 | 게시판(세일 제보, 질문, 자유) |
| 만들기 | 모자이크 메이커: 그림·사진 → 브릭 도안 → 설명서 PDF |
| 계정 | 소셜 로그인, 알림 설정 |

전체 설계서: [`docs/blueprint.html`](docs/blueprint.html) · 화면 시안: [`docs/design.html`](docs/design.html) (웹·모바일·스토리보드)

## 시작하기

맥 기준이다. [Homebrew](https://brew.sh), Node 26, [pnpm](https://pnpm.io), [uv](https://docs.astral.sh/uv/)가 필요하다.

```bash
brew bundle     # PostgreSQL 18, Redis
pnpm install
pnpm dev
```

웹은 http://localhost:3000, 스토리북은 http://localhost:6006 에서 열린다. `Ctrl+C` 를 누르면 DB 까지 모두 꺼진다.

## 개발 방식

- 스택: pnpm + Turborepo · Next.js(App Router) + Relay · Django + Strawberry GraphQL · PostgreSQL · Redis · Celery
- 구조: 프론트 FSD, 서버 DDD
- SDD: 요구사항 폴더(`requirements/features/{기능}/BB-{번호}-…`, [견본](requirements/examples/wishlist/BB-0-save-and-list/README.md)) → `/bb-plan` → `/bb-orchestrate` → `/bb-validate` → `/bb-deliver`
- 규칙: [`CLAUDE.md`](CLAUDE.md), [`.claude/rules/`](.claude/rules)

## 만드는 순서

1. **핵심** — 계정, 카탈로그, 세트 상세, 가격 비교, 구제품 링크, 관심 세트, 단종 D-day → 첫 공개
2. **팬 도구** — 목표가 알림, 진열장 매칭, 정품 체크리스트, 게시판
3. **만들기** — 모자이크 메이커

## 지키는 원칙

- 쇼핑몰을 크롤링하지 않습니다. 가격은 제휴 API·피드로만 주기적으로 갱신합니다(실시간 아님).
- 레고 공식 사진과 설명서는 복제하지 않습니다. 이미지는 LDraw 렌더와 회원 사진만 씁니다.
- 데이터 출처: [Rebrickable](https://rebrickable.com/downloads/) (출처 표시), [LDraw Parts Library](https://www.ldraw.org/) (CC BY).

## 브랜드

- 컬러: 베이스플레이트 그린 `#1E8E4E`, 시그널 오렌지 `#FF7A1A`, 잉크 `#15171C`, 페이퍼 `#F6F4EE`, 스카이 `#2F80ED`
- 글꼴: Outfit ExtraBold(로고·숫자), Pretendard(한글)

## 라이선스

코드는 [MIT 라이선스](LICENSE)입니다. 단, BrickBell 이름과 로고는 라이선스 대상이 아니며 허락 없이 쓸 수 없습니다.

---

LEGO® is a trademark of the LEGO Group of companies which does not sponsor, authorize or endorse this site. BrickBell은 LEGO 그룹과 관련이 없는 팬 프로젝트입니다.
