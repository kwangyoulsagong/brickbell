---
paths:
  - "packages/design-system/**"
  - "**/*.stories.tsx"
---
# Storybook 규칙

- DS 컴포넌트는 **스토리 없이 머지하지 않는다.** 웹의 `entities/*/ui` 표시 컴포넌트도 스토리를 권장한다(Relay fragment 는 mock resolver 로).
- 형식: CSF3, `satisfies Meta<typeof X>`. 제목: `Design System/{그룹}/{이름}` · `Web/Entities/{slice}/{이름}`.
- 필수 스토리: `Default` · 각 `variant` · `Disabled` · `Loading`(있으면) · `LongText`(줄바꿈·말줄임) · `Dark`.
- `args` 로 조작 가능하게 두고, 이벤트는 `fn()` 으로 기록.
- 상호작용은 `play` 함수로 검증(클릭 → 상태 변화 단언). 접근성 애드온(a11y) 경고 0 을 목표로.
- 뷰포트: `mobile`(390) · `tablet`(768) · `desktop`(1280) 세 가지를 프리셋으로.
- 문구 샘플은 실제 서비스 말투로(`writing-style.md`). "Lorem ipsum" 금지.
- 토큰 페이지: `Design System/Tokens` 에 색·타이포·간격을 렌더한다(코드 토큰에서 자동 생성).
- 시각 회귀(Chromatic 등)는 나중에 붙인다 — 붙이면 이 문서에 기준을 추가.
