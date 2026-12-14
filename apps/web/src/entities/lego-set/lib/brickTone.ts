/** 브릭 그림 색. Tailwind 가 찾을 수 있게 클래스를 통째로 적는다. */
const BRICK_TONES = [
  'bg-brick-slate-bg text-brick-slate',
  'bg-brick-moss-bg text-brick-moss',
  'bg-brick-steel-bg text-brick-steel',
  'bg-brick-leaf-bg text-brick-leaf',
  'bg-brick-umber-bg text-brick-umber',
  'bg-brick-graphite-bg text-brick-graphite',
  'bg-brick-plum-bg text-brick-plum',
  'bg-brick-teal-bg text-brick-teal',
] as const;

export type BrickTone = (typeof BRICK_TONES)[number];

/** 테마 순서대로 색을 돌려 쓴다. 옆에 있는 테마와 색이 겹치지 않는다. */
export function brickToneAt(themeIndex: number): BrickTone {
  return BRICK_TONES[themeIndex % BRICK_TONES.length] ?? BRICK_TONES[0];
}
