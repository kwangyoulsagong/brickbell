---
paths:
  - "apps/web/**"
  - "packages/design-system/**"
---
# 디자인 규칙

> 시안: `docs/design.html`. 느낌은 담백한 한국 소비자 서비스 — 흰 바탕, 큰 굵은 글씨, 말 걸듯 쓴 문구, 둥근 카드, 색은 필요한 곳에만.

## 토큰 — 원시(primitive) → 시멘틱(semantic) 2단

**컴포넌트·화면 코드는 시멘틱 토큰만 쓴다.** 원시 토큰과 hex 는 토큰 파일 안에서만 쓴다.
다크 모드·리브랜딩은 시멘틱 → 원시 매핑만 바꾼다.

```
packages/design-system/tokens/
├── primitive.ts     # 색 사다리·글자·간격·반경 값 (이름 = 무엇인지)
├── semantic.ts      # 용도 이름 → 원시 토큰 (light / dark 두 벌)
└── build.ts         # dist/theme.css 생성 — CSS 변수(--bb-*) + Tailwind 4 @theme. 토큰 페이지는 스토리가 토큰 파일에서 바로 그린다
```

### 원시 토큰 (값)
| 그룹 | 단계 | 기준 값 |
|---|---|---|
| `green` | 50~900 | 500 = #1E8E4E (브랜드) · 600 = #1A7F45 (글자·버튼). 나머지 값은 `primitive.ts` |
| `orange` | 50~900 | 500 = #FF7A1A (로고·장식) · 700 = #B54E08 (글자·아이콘) |
| `gray` | 0, 50~900 | 0 #FFFFFF · 100 #F2F4F6 · 200 #E5E8EB · 500 #8B95A1 · 600 #646F7C · 700 #4E5968 · 900 #191F28 |
| `sky` | 50~900 | 500 = #2F80ED |
| `paper` | — | #F6F4EE |
| `space` | 0,1,2,3,4,5,6,8,10,12,16 | 4px 배수 (space-4 = 16px) |
| `radius` | sm 8 · md 12 · lg 16 · xl 20 · full 999 | |
| `font` | size 13·14·16·20·22·28·38, weight 400·500·700·800 | |

### 시멘틱 토큰 (용도) — 이 이름만 코드에 쓴다
| 그룹 | 토큰 | light | dark |
|---|---|---|---|
| 배경 | `bg-default` / `bg-subtle` / `bg-brand` | gray-0 / gray-100 / paper | #101215 / #1B1E23 / #1F2420 |
| 면 | `surface-card` / `surface-raised` / `surface-overlay` | gray-100 / gray-0 / 검정 40% | #1B1E23 / #23272E / 검정 60% |
| 글자 | `text-primary` / `text-secondary` / `text-tertiary` / `text-inverse` / `text-link` | gray-900 / gray-700 / gray-600 / gray-0 / sky-600 | #ECEEF1 / #B0B8C1 / #7E8792 / gray-900 / sky-300 |
| 선 | `border-default` / `border-focus` | gray-200 / sky-500 | #2A2E35 / sky-300 |
| 행동 | `action-primary` / `-hover` / `-pressed` / `action-secondary` | green-600 / 700 / 800 / gray-100 | green-400 / 300 / 400 / #1B1E23 |
| 신호 | `feedback-dday` / `feedback-dday-subtle` | orange-700 / orange-50 | orange-400 / #3A2414 |
| 신호 | `feedback-price-down` / `feedback-price-down-subtle` | green-600 / green-50 | green-300 / #163524 |
| 신호 | `feedback-error` / `feedback-success` / `feedback-info` | orange-700 / green-600 / sky-600 | orange-300 / green-300 / sky-300 |
| 광고 | `notice-affiliate-bg` / `notice-affiliate-text` | #FFF8E1 / #5A4A1A | #2B2614 / #E9D9A6 |
| 브릭 그림 | `brick-{색}` / `brick-{색}-bg` — slate·moss·steel·leaf·umber·graphite·plum·teal. 세트 사진 자리 전용 | `semantic.ts` | `semantic.ts` |

- Tailwind 클래스는 시멘틱 이름 그대로: `bg-surface-card`, `text-text-secondary` 대신 **`text-secondary`**(`build.ts` 가 묶음마다 자리를 나눈다), `border-default`, `bg-action-primary`.
- 새 색이 필요하면 원시 토큰부터 추가하지 말고 **용도(시멘틱)를 먼저 정한다.** 기존 용도로 표현되면 새로 만들지 않는다.
- 컴포넌트 전용 토큰(`button-primary-bg`)은 시멘틱으로 표현이 안 될 때만 DS 안에서 정의한다.
- `orange` 계열 신호는 **단종 D-day·알림·에러에만**. 레고 빨강(#D01012 계열)과 빨강+노랑 조합 금지(`legal.md` §1).
- 시안(`docs/*.html`)의 색이 이 표와 다르면 **이 표가 맞다.** 시안의 주황 #C95A0C(흰 바탕 4.24:1), 초록 버튼 #1E8E4E(4.17:1), 회색 #8B95A1(3.04:1)은 기준에 못 미쳐 진하게 바꿨다.
- 흰 바탕 대비(2026-12-14 계산): `feedback-dday` 5.17 · `action-primary` 위 흰 글자 5.04 · `text-tertiary` 5.11. `surface-card` 위에서도 모두 4.5 를 넘는다.
- 대비: 본문 글자 4.5:1, 큰 글자·아이콘 3:1 이상. 토큰을 추가하면 light·dark 둘 다 잰다. `tokens/semantic.test.ts` 에 짝을 더하면 테스트가 막아 준다.

## 타이포
- 한글: Pretendard. 숫자·로고: Outfit 800.
- 크기 4단: 제목 28~38 / 소제목 20~22 / 본문 16 / 메타 13~14. 13px 미만 금지.
- 제목 `letter-spacing: -0.025em`, `text-wrap: balance`.

## 간격·모양
- 4px 그리드. 카드 padding 20~22, radius 20(카드)·12(버튼·입력)·999(칩).
- 그림자 없이 면(surface)으로 구분. 테두리는 `surface-2` 1px 만.
- 터치 대상 최소 44px. 포커스 링은 `sky` 3px, `outline-offset: 2px`.

## 레이아웃
- 웹: 본문 최대 1080px, 2단(콘텐츠 | 따라다니는 사이드 패널). 모바일: 한 줄 + 아래 탭 5개.
- 한 카드에 중요한 숫자 하나. 가격은 Outfit 큰 숫자, 단종은 orange 큰 D-day.

## 금지
보라 그라디언트, 이모지 아이콘, 큰 소프트 그림자, 전부 가운데 정렬, 장식용 모노스페이스 라벨, 레고 공식 이미지.
