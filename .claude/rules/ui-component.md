---
paths:
  - "packages/design-system/**"
  - "apps/web/src/shared/ui/**"
---
# UI 컴포넌트 규칙

## 어디에 두나
- **packages/design-system**: 도메인을 모르는 원자·분자(Button, Chip, Card, Field, Toggle, Sheet, Toast, Tabs, Skeleton, DDay, Price). GraphQL·Relay·Next·도메인 타입 import 금지.
- **apps/web/src/shared/ui**: 이 앱에서만 쓰는 범용 조각(DS 로 올리기 전 단계). 두 번 이상 다른 slice 에서 쓰면 DS 로 승격.
- 도메인이 들어가면 FSD slice 의 `ui/` 로 (`entities/lego-set/ui/SetCard`).

## 작성
- 파일 PascalCase, named export 만(default export 금지). Props 는 `interface {Name}Props`.
- 변형은 `cva` 로 정의하고 `VariantProps` 를 Props 에 합친다. 변형 키: `variant`(primary·secondary·ghost)·`size`(sm·md·lg)·`tone`.
- 스타일은 Tailwind + **시멘틱 토큰 클래스만**(`design.md` §토큰). 원시 토큰(`green-500`)·hex·임의 색값 금지. 동적 계산 값만 `style`.
- `className` 은 마지막에 병합(`cn()` = clsx + tailwind-merge). 조건부 클래스는 삼항 + `''`.
- `forwardRef` 는 DOM 접근이 필요할 때만, `displayName` 필수. React 19 면 `ref` prop.
- 제어/비제어: 값이 있는 컴포넌트는 `value`+`onChange`(제어)와 `defaultValue`(비제어)를 둘 다 지원.
- 상태 prop 이름: `isDisabled`·`isLoading`·`isSelected`(boolean 은 is/has 접두).
- 접근성: 네이티브 요소 우선(`button`, `input`). 커스텀 위젯은 Radix 같은 헤드리스로 role·키보드 처리. 아이콘만 있는 버튼은 `aria-label` 필수.
- 비즈니스 로직 금지 — 표시와 이벤트 전달만.

## 한 컴포넌트 = 한 폴더
```
Button/
├── Button.tsx
├── Button.variants.ts     # cva
├── Button.stories.tsx     # storybook.md
├── Button.test.tsx        # 상호작용·접근성
└── index.ts
```

## 리뷰 체크
- 다크 모드·모바일 폭 360px·키보드 조작에서 깨지지 않는가
- 로딩·비활성·에러 상태가 있는가
- 문구가 `writing-style.md` 해요체인가
