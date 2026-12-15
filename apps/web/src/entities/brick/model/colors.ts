export interface BrickColor {
  /** Rebrickable 의 색 번호 */
  id: string;
  /** 원본 영어 이름 */
  name: string;
  hex: string;
  isClear?: boolean;
}

/**
 * 많이 쓰인 순서로 불투명 30색과 투명 8색. 세트에 들어간 부품 수로 94%가 이 안에 든다(Rebrickable, 2026-12-14).
 * 화면 색이 아니라 브릭의 색이라 토큰으로 두지 않는다.
 */
export const BRICK_COLORS: readonly BrickColor[] = [
  { id: '0', name: 'Black', hex: '#05131d' },
  { id: '71', name: 'Light Bluish Gray', hex: '#a0a5a9' },
  { id: '15', name: 'White', hex: '#ffffff' },
  { id: '72', name: 'Dark Bluish Gray', hex: '#6c6e68' },
  { id: '4', name: 'Red', hex: '#c91a09' },
  { id: '14', name: 'Yellow', hex: '#f2cd37' },
  { id: '1', name: 'Blue', hex: '#0055bf' },
  { id: '19', name: 'Tan', hex: '#e4cd9e' },
  { id: '70', name: 'Reddish Brown', hex: '#582a12' },
  { id: '7', name: 'Light Gray', hex: '#9ba19d' },
  { id: '2', name: 'Green', hex: '#237841' },
  { id: '28', name: 'Dark Tan', hex: '#958a73' },
  { id: '297', name: 'Pearl Gold', hex: '#aa7f2e' },
  { id: '272', name: 'Dark Blue', hex: '#0a3463' },
  { id: '25', name: 'Orange', hex: '#fe8a18' },
  { id: '320', name: 'Dark Red', hex: '#720e0f' },
  { id: '27', name: 'Lime', hex: '#bbe90b' },
  { id: '84', name: 'Medium Nougat', hex: '#aa7d55' },
  { id: '322', name: 'Medium Azure', hex: '#36aebf' },
  { id: '191', name: 'Bright Light Orange', hex: '#f8bb3d' },
  { id: '484', name: 'Dark Orange', hex: '#a95500' },
  { id: '10', name: 'Bright Green', hex: '#4b9f4a' },
  { id: '288', name: 'Dark Green', hex: '#184632' },
  { id: '378', name: 'Sand Green', hex: '#a0bcac' },
  { id: '308', name: 'Dark Brown', hex: '#352100' },
  { id: '179', name: 'Flat Silver', hex: '#898788' },
  { id: '3', name: 'Dark Turquoise', hex: '#008f9b' },
  { id: '8', name: 'Dark Gray', hex: '#6d6e5c' },
  { id: '29', name: 'Bright Pink', hex: '#e4adc8' },
  { id: '321', name: 'Dark Azure', hex: '#078bc9' },
  { id: '47', name: 'Trans-Clear', hex: '#fcfcfc', isClear: true },
  { id: '41', name: 'Trans-Light Blue', hex: '#aeefec', isClear: true },
  { id: '36', name: 'Trans-Red', hex: '#c91a09', isClear: true },
  { id: '182', name: 'Trans-Orange', hex: '#f08f1c', isClear: true },
  { id: '46', name: 'Trans-Yellow', hex: '#f5cd2f', isClear: true },
  { id: '33', name: 'Trans-Dark Blue', hex: '#0020a0', isClear: true },
  { id: '40', name: 'Trans-Brown', hex: '#635f52', isClear: true },
  { id: '42', name: 'Trans-Neon Green', hex: '#f8f184', isClear: true },
];

export const DEFAULT_COLOR = '4';
export const BASEPLATE_COLOR = '2';

const COLORS_BY_ID = new Map(BRICK_COLORS.map((color) => [color.id, color]));
export const findColor = (id: string): BrickColor | null => COLORS_BY_ID.get(id) ?? null;
