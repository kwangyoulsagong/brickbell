---
id: BB-{번호}
title: Design System > {컴포넌트}
scope: ds
related: []
priority: medium
labels: []
created: YYYY-MM-DD
---

## Summary

지금은 {현재 상태}. {컴포넌트}를 {추가 / 바꾼다}.

---

## Layout Explanation

<!-- 모양 정의. 크기별 높이·여백·간격·모서리·글자를 숫자로. -->

- `md` 높이 {44px}, 안쪽 여백 좌우 {16px}, 아이콘과 글자 사이 {6px}, 모서리 {12px}.
- 글자 {16 / 700}. 아이콘 {20px}.
- `sm` 은 높이 {36px}, 여백 {12px}, 글자 {14}.

---

## Feature Description

<!-- 변형·상태 정의. -->

| 변형 | 배경 | 글자 | 테두리 |
|---|---|---|---|
| primary | `action-primary` | `text-inverse` | 없음 |
| secondary | `action-secondary` | `text-primary` | 없음 |

| 상태 | 변화 |
|---|---|
| hover | `action-primary-hover` |
| 눌림 | `action-primary-pressed`, scale .98 |
| 비활성 | 투명도 40%, 클릭 안 됨 |
| 로딩 | 글자 자리에 스피너, 폭 유지 |
| 포커스 | `border-focus` 3px 링, offset 2px |

- 키보드: {Enter·Space 로 실행}. 아이콘만 있으면 `aria-label` 필수.

---

## Token Specs

<!-- 토큰 정의. 새 시멘틱 토큰이 필요하면 여기서 정하고 design.md 표도 고친다. -->

- 사용하는 시멘틱 토큰: {action-primary, text-inverse, border-focus}.
- 새 토큰: 없음 / `{이름}` light {원시} · dark {원시} — 이유: {}.

---

## Story Integration

<!-- storybook.md -->

- `Design System/{그룹}/{이름}`: Default · {각 variant} · Disabled · Loading · LongText · Dark.
- `play`: {클릭하면 onClick 1회}.
- 접근성 애드온 경고 0. 뷰포트 mobile·desktop.
