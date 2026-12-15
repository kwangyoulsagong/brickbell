import type { Brick } from '../model/types';
import type { BuildWorld } from './buildWorld';

/** 한 단계에 이보다 많으면 어디에 놓는지 찾기 어렵다 */
const MOST_IN_STEP = 12;

/**
 * 조립 순서. 놓은 순서가 아니라 높이 순서다.
 * 이미 놓인 것에 붙는 브릭 중 가장 낮은 것부터 고르므로 허공에 놓는 단계가 없다.
 */
export function listSteps(world: BuildWorld): Brick[][] {
  const { solids } = world;
  const placed = new Set<number>();
  const ready = new Set<number>();
  const heightOf = (key: number) => solids.get(key)?.bounds.low[1] ?? 0;
  const place = (key: number) => {
    placed.add(key);
    ready.delete(key);
    for (const other of world.neighborsOf(key)) if (!placed.has(other)) ready.add(other);
  };
  const toBricks = (keys: readonly number[]) => keys.flatMap((key) => solids.get(key)?.brick ?? []);
  /** 뒤에서 앞으로, 왼쪽에서 오른쪽으로. 같은 높이에서 손이 이리저리 옮겨 다니지 않는다 */
  const isBefore = (a: number, b: number) => {
    const [first, second] = [solids.get(a)?.bounds.low ?? [0, 0, 0], solids.get(b)?.bounds.low ?? [0, 0, 0]];
    return first[1] - second[1] || first[2] - second[2] || first[0] - second[0];
  };
  const nextKey = () => [...ready].reduce((best, key) => (isBefore(key, best) < 0 ? key : best), [...ready][0] ?? 0);

  const ground = [...solids.values()].filter(({ isGround }) => isGround).map(({ brick }) => brick.key);
  ground.forEach(place);
  const steps = ground.length > 0 ? [toBricks(ground)] : [];
  while (ready.size > 0) {
    const height = heightOf(nextKey());
    const step: number[] = [];
    while (ready.size > 0 && step.length < MOST_IN_STEP) {
      const key = nextKey();
      if (heightOf(key) !== height) break;
      place(key);
      step.push(key);
    }
    steps.push(toBricks(step));
  }
  return steps;
}

export interface PartCount {
  part: string;
  color: string;
  count: number;
}

/** 같은 부품이라도 색이 다르면 따로 센다. 많은 것부터 나온다 */
export function countParts(bricks: readonly Brick[]): PartCount[] {
  const counts = new Map<string, PartCount>();
  for (const { part, color } of bricks) {
    const key = `${part} ${color}`;
    const known = counts.get(key);
    if (known) known.count += 1;
    else counts.set(key, { part, color, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
}
