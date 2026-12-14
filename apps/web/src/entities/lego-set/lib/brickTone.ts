import { sumLetters } from './sumLetters';

/** 그림의 바탕과 주된 색, 그리고 짝 색. Tailwind 가 찾을 수 있게 클래스를 통째로 적는다. */
export const BRICK_TONES = [
  { base: 'bg-brick-slate-bg text-brick-slate', accent: 'stroke-brick-teal' },
  { base: 'bg-brick-moss-bg text-brick-moss', accent: 'stroke-brick-umber' },
  { base: 'bg-brick-steel-bg text-brick-steel', accent: 'stroke-brick-plum' },
  { base: 'bg-brick-leaf-bg text-brick-leaf', accent: 'stroke-brick-graphite' },
  { base: 'bg-brick-umber-bg text-brick-umber', accent: 'stroke-brick-steel' },
  { base: 'bg-brick-graphite-bg text-brick-graphite', accent: 'stroke-brick-leaf' },
  { base: 'bg-brick-plum-bg text-brick-plum', accent: 'stroke-brick-moss' },
  { base: 'bg-brick-teal-bg text-brick-teal', accent: 'stroke-brick-slate' },
] as const;

export type BrickTone = (typeof BRICK_TONES)[number];

/** 세트 번호로 색을 정한다. 정렬이 바뀌어도 같은 세트는 같은 색이다. */
export function pickTone(setNumber: string): BrickTone {
  return BRICK_TONES[sumLetters(setNumber) % BRICK_TONES.length] ?? BRICK_TONES[0];
}
