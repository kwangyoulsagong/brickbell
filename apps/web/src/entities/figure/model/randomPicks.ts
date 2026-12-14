import { EMPTY_DESIGN, type FigurePicks } from './design';
import { FACES, FIGURE_COLORS } from './palette';
import { FIGURE_PARTS } from './parts';
import { PART_KINDS, type FigurePart, type PartKind } from './types';

/** 늘 다 갖추면 비슷해 보인다. 가끔은 비워 둔다 */
const HAT_CHANCE = 0.5;
const NECK_CHANCE = 0.6;
const HAND_CHANCE = 0.85;
/** 꼬리나 치마는 가끔 나와야 반갑다 */
const SPECIAL_CHANCE = 0.12;

/** 무엇부터 고를지 막막할 때 한 벌을 입혀 준다. 피부는 사람이 고른 그대로 둔다 */
export function randomPicks(current: FigurePicks, random: () => number): FigurePicks {
  const choose = <Item>(items: readonly Item[]) => items[Math.floor(random() * items.length)];
  const part = (kind: PartKind) => choose(FIGURE_PARTS.filter((one: FigurePart) => one.kind === kind))?.id ?? null;
  const color = () => choose(FIGURE_COLORS)?.value ?? current.colors.legs;

  return {
    skin: current.skin,
    face: choose(FACES) ?? current.face,
    parts: {
      ...EMPTY_DESIGN.picks.parts,
      legs: random() < SPECIAL_CHANCE ? part('legs') : null,
      head: part(random() < HAT_CHANCE ? 'headwear' : 'hair'),
      neck: random() < NECK_CHANCE ? part('neckwear') : null,
      hand: random() < HAND_CHANCE ? part('handheld') : null,
    },
    colors: Object.fromEntries(PART_KINDS.map((kind) => [kind, color()])) as FigurePicks['colors'],
  };
}
