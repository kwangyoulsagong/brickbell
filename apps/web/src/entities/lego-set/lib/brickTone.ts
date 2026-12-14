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

/** 테마의 주소 이름으로 색을 정한다. 테마가 늘거나 순서가 바뀌어도 색은 그대로다. */
export function brickToneOf(themeSlug: string): BrickTone {
  const letterSum = Array.from(themeSlug).reduce((sum, letter) => sum + letter.charCodeAt(0), 0);
  return BRICK_TONES[letterSum % BRICK_TONES.length] ?? BRICK_TONES[0];
}
