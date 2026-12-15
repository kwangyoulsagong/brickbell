import type { Brick } from '../model/types';
import type { Box } from './brickFile';
import type { BuildWorld } from './buildWorld';

/** 설명서를 만드는 사람들은 한 단계에 2~10개, 대개 4~6개를 권한다 (BB-9 2026-12-15 조사) */
export const MOST_IN_STEP = 8;
/** 한 스터드 폭. 이만큼 안에 있으면 맞물리지 않아도 한 곳으로 본다. 바닥판 위에 나란히 깐 타일이 한 묶음이 된다 */
const NEAR_GAP = 200;

/** 자동으로 나눈 한 단계. group 은 몇 번째 묶음인지다 */
export interface AutoStep {
  bricks: Brick[];
  group: number;
}

const grow = ({ low, high }: Box, by: number): Box => ({
  low: [low[0] - by, low[1] - by, low[2] - by],
  high: [high[0] + by, high[1] + by, high[2] + by],
});

/** 낮은 것, 뒤에 있는 것, 왼쪽에 있는 것 순서. 같은 높이에서 손이 이리저리 옮겨 다니지 않는다 */
function compareBy(world: BuildWorld) {
  const lowOf = (key: number) => world.solids.get(key)?.bounds.low ?? [0, 0, 0];
  return (a: number, b: number) => {
    const [first, second] = [lowOf(a), lowOf(b)];
    return first[1] - second[1] || first[2] - second[2] || first[0] - second[0] || a - b;
  };
}

/** 묶음을 찾을 때 쓰는 칸. 월드의 칸은 바닥만 나눠서 높은 작품에서는 한 칸에 수천 개가 든다 */
const GROUP_CELL = 800;
const cellNamesOf = ({ low, high }: Box): string[] => {
  const names: string[] = [];
  const range = (axis: 0 | 1 | 2) => [Math.floor(low[axis] / GROUP_CELL), Math.floor(high[axis] / GROUP_CELL)] as const;
  const [[x0, x1], [y0, y1], [z0, z1]] = [range(0), range(1), range(2)];
  for (let x = x0; x <= x1; x++)
    for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) names.push(`${x},${y},${z}`);
  return names;
};
const isNear = (a: Box, b: Box) =>
  ([0, 1, 2] as const).every(
    (axis) => a.low[axis] <= b.high[axis] + NEAR_GAP && b.low[axis] <= a.high[axis] + NEAR_GAP,
  );

/**
 * keys 를 묶음으로 나눈다. 맞물렸거나 한 스터드 폭 안에 있는 것끼리 한 묶음이다.
 * 바닥판 위에 떨어져 선 기둥 넷은 묶음 넷이다. 묶음은 가장 낮은 브릭이 낮은 것부터, 묶음 안도 낮은 것부터 준다
 */
export function findGroups(world: BuildWorld, keys: ReadonlySet<number>): number[][] {
  const compare = compareBy(world);
  const cells = new Map<string, number[]>();
  for (const key of keys) {
    const bounds = world.solids.get(key)?.bounds;
    if (!bounds) continue;
    for (const name of cellNamesOf(grow(bounds, NEAR_GAP))) {
      const cell = cells.get(name);
      if (cell) cell.push(key);
      else cells.set(name, [key]);
    }
  }
  const seen = new Set<number>();
  const groups: number[][] = [];
  for (const start of [...keys].sort(compare)) {
    if (seen.has(start)) continue;
    seen.add(start);
    const group = [start];
    const join = (other: number) => {
      seen.add(other);
      group.push(other);
    };
    for (const key of group) {
      for (const other of world.neighborsOf(key)) if (keys.has(other) && !seen.has(other)) join(other);
      const bounds = world.solids.get(key)?.bounds;
      if (!bounds) continue;
      // 이미 묶음에 든 것은 거리를 재지 않는다. 빽빽한 작품에서 대부분이 그렇다
      for (const name of cellNamesOf(bounds)) {
        for (const other of cells.get(name) ?? []) {
          if (seen.has(other)) continue;
          const otherBounds = world.solids.get(other)?.bounds;
          if (otherBounds && isNear(bounds, otherBounds)) join(other);
        }
      }
    }
    groups.push(group.sort(compare));
  }
  return groups;
}

/**
 * 끊지 않은 단계를 자동으로 나눈다. settled 는 이미 놓인 것이다(바닥판, 앞 섹션).
 * 한 묶음을 다 쌓아야 다음 묶음으로 간다. 묶음 안에서는 놓인 것에 붙는 브릭만 고르므로 허공에 놓는 단계가 없다.
 * 방금 놓은 브릭에 닿고 그보다 낮지 않은 것을 먼저 골라 기둥 하나를 위까지 올린 뒤 옆으로 간다
 */
export function splitSteps(world: BuildWorld, keys: ReadonlySet<number>, settled: ReadonlySet<number>): AutoStep[] {
  const compare = compareBy(world);
  const heightOf = (key: number) => world.solids.get(key)?.bounds.low[1] ?? 0;
  const toBricks = (picked: readonly number[]) => picked.flatMap((key) => world.solids.get(key)?.brick ?? []);
  const placed = new Set(settled);
  const steps: AutoStep[] = [];

  for (const [index, group] of findGroups(world, keys).entries()) {
    const members = new Set(group);
    const ready = new Set(group.filter((key) => world.neighborsOf(key).some((other) => placed.has(other))));
    // 덩어리 장면처럼 받침이 없으면 가장 낮은 브릭에서 시작한다
    if (ready.size === 0 && group[0] !== undefined) ready.add(group[0]);
    let step: number[] = [];
    let last: number | null = null;
    const flush = () => {
      if (step.length > 0) steps.push({ bricks: toBricks(step), group: index });
      step = [];
    };
    const pick = (): number => {
      const touching =
        last === null
          ? []
          : world.neighborsOf(last).filter((key) => ready.has(key) && heightOf(key) >= heightOf(last ?? key));
      const pool = touching.length > 0 ? touching : [...ready];
      return pool.reduce((best, key) => (compare(key, best) < 0 ? key : best));
    };
    while (ready.size > 0) {
      const key = pick();
      const inStep = new Set(step);
      const isConnected = world.neighborsOf(key).some((other) => inStep.has(other));
      const isSameHeight = step[0] !== undefined && heightOf(step[0]) === heightOf(key);
      if (step.length >= MOST_IN_STEP || (step.length > 0 && !isConnected && !isSameHeight)) flush();
      placed.add(key);
      ready.delete(key);
      for (const other of world.neighborsOf(key)) if (members.has(other) && !placed.has(other)) ready.add(other);
      step.push(key);
      last = key;
    }
    flush();
  }
  return steps;
}

/** 브릭 번호마다 몇 번째 묶음인지 */
export function indexGroups(groups: readonly (readonly number[])[]): Map<number, number> {
  return new Map(groups.flatMap((group, index) => group.map((key): [number, number] => [key, index])));
}

/** 단계의 브릭이 가장 많이 속한 묶음. 끊은 단계에 무엇을 만드는지 표시할 때 쓴다 */
export function groupOfStep(groupIndex: ReadonlyMap<number, number>, bricks: readonly Brick[]): number {
  const counts = new Map<number, number>();
  for (const { key } of bricks) {
    const group = groupIndex.get(key);
    if (group !== undefined) counts.set(group, (counts.get(group) ?? 0) + 1);
  }
  return [...counts].reduce((best, entry) => (entry[1] > best[1] ? entry : best), [0, 0])[0];
}

export interface PartCount {
  part: string;
  color: string;
  count: number;
}

/** 같은 부품이라도 색이 다르면 따로 센다. 많은 것부터 나온다 */
export function countParts(bricks: readonly Pick<Brick, 'part' | 'color'>[]): PartCount[] {
  const counts = new Map<string, PartCount>();
  for (const { part, color } of bricks) {
    const key = `${part} ${color}`;
    const known = counts.get(key);
    if (known) known.count += 1;
    else counts.set(key, { part, color, count: 1 });
  }
  return [...counts.values()].sort((a, b) => b.count - a.count);
}
