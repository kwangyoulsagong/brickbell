/**
 * LEGO 가 미니피겨 모양을 내려 달라고 하면 doll 로 바꾼다 — legal.md §3
 * LDraw 부품도 같이 사라지고 우리가 그린 기본 모양만 남는다.
 */
export const FIGURE_SHAPE: 'minifigure' | 'doll' =
  process.env.NEXT_PUBLIC_FIGURE_SHAPE === 'doll' ? 'doll' : 'minifigure';
