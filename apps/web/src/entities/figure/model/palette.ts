export interface PaletteColor {
  name: string;
  value: string;
}

/** 그리기와 부품이 같이 쓰는 열두 색. 화면 색이 아니라 피겨의 색이라 토큰으로 두지 않는다 */
export const FIGURE_COLORS: readonly PaletteColor[] = [
  { name: '검정', value: '#1b2a34' },
  { name: '흰색', value: '#f4f4f4' },
  { name: '파랑', value: '#1e5aa8' },
  { name: '하늘', value: '#68c3e2' },
  { name: '초록', value: '#00852b' },
  { name: '연두', value: '#a5ca18' },
  { name: '주황', value: '#d67923' },
  { name: '분홍', value: '#d3359d' },
  { name: '보라', value: '#a06eb9' },
  { name: '갈색', value: '#5f3109' },
  { name: '살구', value: '#ffc995' },
  { name: '회색', value: '#969696' },
];

export const SKIN_COLORS: readonly PaletteColor[] = [
  { name: '노랑', value: '#f7c815' },
  { name: '살구', value: '#f2c193' },
  { name: '갈색', value: '#8a5a36' },
];

/** 지우개는 종이와 같은 색으로 덮는다 */
export const PAPER_COLOR = '#ffffff';

export const FACES = ['웃는 얼굴', '졸린 얼굴', '놀란 얼굴', '안경 쓴 얼굴'] as const;
export type Face = (typeof FACES)[number];

export function colorName(value: string): string {
  return [...FIGURE_COLORS, ...SKIN_COLORS].find((color) => color.value === value)?.name ?? '';
}
