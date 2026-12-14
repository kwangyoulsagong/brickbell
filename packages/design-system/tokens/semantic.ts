import { primitive } from './primitive.ts';

const { green, orange, gray, sky, paper } = primitive;

interface ThemeValue {
  light: string;
  dark: string;
}

/**
 * 시멘틱 토큰: 용도에 이름을 붙인다. 화면 코드는 이 이름만 쓴다.
 * 묶음 이름이 곧 Tailwind 자리다 — background.default → `bg-default`, text.primary → `text-primary`.
 * color 묶음은 어디에나 쓴다 — `bg-action-primary`, `text-feedback-dday`.
 */
export const semantic = {
  background: {
    default: { light: gray[0], dark: '#101215' },
    subtle: { light: gray[100], dark: '#1B1E23' },
    brand: { light: paper, dark: '#1F2420' },
  },
  text: {
    primary: { light: gray[900], dark: '#ECEEF1' },
    secondary: { light: gray[700], dark: '#B0B8C1' },
    tertiary: { light: gray[600], dark: '#7E8792' },
    inverse: { light: gray[0], dark: gray[900] },
    link: { light: sky[600], dark: sky[300] },
  },
  border: {
    default: { light: gray[200], dark: '#2A2E35' },
    focus: { light: sky[500], dark: sky[300] },
  },
  color: {
    'surface-card': { light: gray[100], dark: '#1B1E23' },
    'surface-raised': { light: gray[0], dark: '#23272E' },
    /** 제품 사진이 놓이는 자리. 사진이 대부분 흰 배경이라 다크에서도 흰색이다. */
    'surface-photo': { light: gray[0], dark: gray[0] },
    'surface-overlay': { light: 'rgb(0 0 0 / 40%)', dark: 'rgb(0 0 0 / 60%)' },
    'action-primary': { light: green[600], dark: green[400] },
    'action-primary-hover': { light: green[700], dark: green[300] },
    'action-primary-pressed': { light: green[800], dark: green[400] },
    'action-secondary': { light: gray[100], dark: '#1B1E23' },
    'feedback-dday': { light: orange[700], dark: orange[400] },
    'feedback-dday-subtle': { light: orange[50], dark: '#3A2414' },
    'feedback-price-down': { light: green[600], dark: green[300] },
    'feedback-price-down-subtle': { light: green[50], dark: '#163524' },
    'feedback-error': { light: orange[700], dark: orange[300] },
    'feedback-success': { light: green[600], dark: green[300] },
    'feedback-info': { light: sky[600], dark: sky[300] },
    // 세트 사진이 없는 자리에 그리는 브릭 그림 전용. 빨강과 노랑은 넣지 않는다 — legal.md §1
    /** 브릭 그림의 스터드. 18% 로 옅게 얹는다. */
    'brick-stud': { light: gray[0], dark: gray[0] },
    'brick-slate': { light: '#4A4F6A', dark: '#8A90B0' },
    'brick-slate-bg': { light: '#E9E9F0', dark: '#23252F' },
    'brick-moss': { light: '#4F6F5A', dark: '#86A892' },
    'brick-moss-bg': { light: '#E8EFE9', dark: '#1F2823' },
    'brick-steel': { light: '#6D7F8F', dark: '#93A7B8' },
    'brick-steel-bg': { light: '#E7EEF4', dark: '#20272D' },
    'brick-leaf': { light: '#5B8C3A', dark: '#8DBB6C' },
    'brick-leaf-bg': { light: '#EBF2E7', dark: '#222A1D' },
    'brick-umber': { light: '#6B4A2F', dark: '#B08D6E' },
    'brick-umber-bg': { light: '#F0E9E2', dark: '#2B241E' },
    'brick-graphite': { light: '#3A3F47', dark: '#8C939D' },
    'brick-graphite-bg': { light: '#ECEEF1', dark: '#24272B' },
    'brick-plum': { light: '#7A5673', dark: '#B48CAC' },
    'brick-plum-bg': { light: '#F3EAF1', dark: '#2B222A' },
    'brick-teal': { light: '#2F7F86', dark: '#63B0B6' },
    'brick-teal-bg': { light: '#E4F1F2', dark: '#1B292A' },
  },
} as const satisfies Record<string, Record<string, ThemeValue>>;

export type ThemeName = keyof ThemeValue;
export type SemanticGroup = keyof typeof semantic;

/** CSS 변수 이름. color 묶음은 이름에 이미 용도가 들어 있어 묶음 이름을 붙이지 않는다. */
export function cssVariableName(group: SemanticGroup, name: string): string {
  return group === 'color' ? `--bb-${name}` : `--bb-${group}-${name}`;
}
