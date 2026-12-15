import type { Brick, BrickDraft } from '../model/types';
import type { Box } from './brickFile';
import { doBoxesMeet, studBox, touch, type Contact } from './contact';
import type { Solid } from './solid';
import type { Steps } from './turns';

/** 32mm. 가까운 브릭만 보려고 바닥을 이 크기의 칸으로 나눈다 */
const CELL = 800;
/** 스터드가 옆 브릭의 칸까지 나올 수 있다 */
const REACH = 40;

export interface Ray {
  from: Steps;
  /** 길이는 따지지 않는다 */
  toward: Steps;
}

export interface Hit {
  point: Steps;
  /** 맞은 면이 보는 방향 */
  facing: number;
  key: number;
  distance: number;
}

type PlacedSolid = Solid<Brick>;

/** 빛줄기가 상자에 처음 닿는 곳 */
function hitBox({ from, toward }: Ray, { low, high }: Box): { distance: number; facing: number } | null {
  let [enter, leave] = [-Infinity, Infinity];
  let facing = 0;
  for (const axis of [0, 1, 2] as const) {
    const speed = toward[axis];
    if (speed === 0) {
      if (from[axis] < low[axis] || from[axis] > high[axis]) return null;
      continue;
    }
    const [near, far] = speed > 0 ? [low[axis], high[axis]] : [high[axis], low[axis]];
    const entered = (near - from[axis]) / speed;
    if (entered > enter) {
      enter = entered;
      facing = axis * 2 + (speed > 0 ? 1 : 0);
    }
    leave = Math.min(leave, (far - from[axis]) / speed);
  }
  return enter <= leave && leave > 0 ? { distance: enter, facing } : null;
}

const STUD_RADIUS = 60;
const grow = ({ low, high }: Box, by: number): Box => ({
  low: [low[0] - by, low[1] - by, low[2] - by],
  high: [high[0] + by, high[1] + by, high[2] + by],
});

export function castRay(solids: Iterable<PlacedSolid>, ray: Ray): Hit | null {
  let best: Omit<Hit, 'point'> = { distance: Infinity, facing: 0, key: 0 };
  for (const solid of solids) {
    const near = hitBox(ray, grow(solid.bounds, REACH));
    if (!near || near.distance > best.distance) continue;
    const hits = [
      ...solid.body.map((box) => hitBox(ray, box)),
      ...solid.studs.map((stud) => {
        const hit = hitBox(ray, studBox(stud, STUD_RADIUS));
        return hit && { ...hit, facing: stud.facing };
      }),
    ];
    for (const hit of hits) {
      if (hit && hit.distance > 0 && hit.distance < best.distance) best = { ...hit, key: solid.brick.key };
    }
  }
  if (best.distance === Infinity) return null;
  const { from, toward } = ray;
  const along = (axis: 0 | 1 | 2) => from[axis] + toward[axis] * best.distance;
  return { ...best, point: [along(0), along(1), along(2)] };
}

export type BuildWorld = ReturnType<typeof createWorld>;

/** 놓인 브릭이 서로 어떻게 붙어 있는지 안다. 그리는 것은 모른다 */
export function createWorld() {
  const solids = new Map<number, PlacedSolid>();
  const cells = new Map<string, Set<number>>();
  /** 맞닿은 브릭과, 그 브릭에 가려진 내 스터드 */
  const contacts = new Map<number, Map<number, { covered: number[]; isJoined: boolean }>>();

  const cellsOf = ({ low, high }: Box): string[] => {
    const names: string[] = [];
    for (let x = Math.floor((low[0] - REACH) / CELL); x <= Math.floor((high[0] + REACH) / CELL); x++)
      for (let z = Math.floor((low[2] - REACH) / CELL); z <= Math.floor((high[2] + REACH) / CELL); z++)
        names.push(`${x},${z}`);
    return names;
  };
  const near = (box: Box): PlacedSolid[] => {
    const keys = new Set(cellsOf(box).flatMap((name) => [...(cells.get(name) ?? [])]));
    const reach = grow(box, REACH + 1);
    return [...keys].flatMap((key) => {
      const solid = solids.get(key);
      return solid && doBoxesMeet(solid.bounds, reach) ? [solid] : [];
    });
  };

  /** 놓을 수 있으면 맞닿는 브릭들을 주고, 없으면 null */
  const meet = (candidate: Solid, without?: number): { key: number; contact: Contact }[] | null => {
    if (candidate.bounds.low[1] < 0) return null;
    const met: { key: number; contact: Contact }[] = [];
    for (const solid of near(candidate.bounds)) {
      if (solid.brick.key === without) continue;
      const contact = touch(candidate, solid);
      if (!contact) return null;
      if (contact.coveredA.length + contact.coveredB.length > 0) met.push({ key: solid.brick.key, contact });
    }
    return met;
  };

  const neighborsOf = (key: number) =>
    [...(contacts.get(key) ?? [])].flatMap(([other, { isJoined }]) => (isJoined ? [other] : []));

  /** 바닥판에서 이어져 있는 브릭을 모두 찾는다 */
  const supported = (without?: number): Set<number> => {
    const reached = new Set<number>();
    for (const [key, { isGround }] of solids) if (isGround && key !== without) reached.add(key);
    // 도는 동안 뒤에 더해지는 것까지 본다
    for (const key of reached) {
      for (const other of neighborsOf(key)) if (other !== without) reached.add(other);
    }
    return reached;
  };

  const remove = (key: number) => {
    const solid = solids.get(key);
    if (!solid) return;
    for (const name of cellsOf(solid.bounds)) cells.get(name)?.delete(key);
    for (const other of contacts.get(key)?.keys() ?? []) contacts.get(other)?.delete(key);
    contacts.delete(key);
    solids.delete(key);
  };

  /** 놓을 수 없는 자리면 아무것도 하지 않고 false */
  const add = (solid: PlacedSolid): boolean => {
    const met = meet(solid);
    const { key } = solid.brick;
    if (!met) return false;
    solids.set(key, solid);
    for (const name of cellsOf(solid.bounds)) {
      const cell = cells.get(name);
      if (cell) cell.add(key);
      else cells.set(name, new Set([key]));
    }
    contacts.set(key, new Map());
    for (const { key: other, contact } of met) {
      contacts.get(key)?.set(other, { covered: contact.coveredA, isJoined: contact.isJoined });
      contacts.get(other)?.set(key, { covered: contact.coveredB, isJoined: contact.isJoined });
    }
    return true;
  };

  return {
    solids: solids as ReadonlyMap<number, PlacedSolid>,
    add,
    remove,
    near,
    neighborsOf,
    /** 바닥판은 바닥에 닿기만 하면 되고, 나머지는 하나 이상 맞물려야 한다 */
    canPlace(candidate: Solid<BrickDraft>, without?: number): boolean {
      const met = meet(candidate, without);
      if (!met) return false;
      return candidate.isGround ? candidate.bounds.low[1] === 0 : met.some(({ contact }) => contact.isJoined);
    },
    /** 이 브릭을 빼면 허공에 남는 것들 */
    hangingOn(key: number): number[] {
      const standing = supported();
      const left = supported(key);
      return [...standing].filter((other) => other !== key && !left.has(other));
    },
    unsupported(): number[] {
      const standing = supported();
      return [...solids.keys()].filter((key) => !standing.has(key));
    },
    /** 속이 보이지 않는 브릭에 덮인 스터드는 그릴 필요가 없다. 설명서는 아직 놓지 않은 브릭도 비친다고 본다 */
    coveredStuds(key: number, isSeeThrough: (other: number) => boolean): Set<number> {
      const covered = new Set<number>();
      for (const [other, contact] of contacts.get(key) ?? []) {
        if (!isSeeThrough(other)) contact.covered.forEach((index) => covered.add(index));
      }
      return covered;
    },
    castRay: (ray: Ray) => castRay(solids.values(), ray),
  };
}
