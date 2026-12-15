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

type BestHit = Omit<Hit, 'point'>;
const NO_HIT: BestHit = { distance: Infinity, facing: 0, key: 0 };

function nearestHit(solids: Iterable<PlacedSolid>, ray: Ray, known: BestHit = NO_HIT): BestHit {
  let best = known;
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
  return best;
}

function toHit({ from, toward }: Ray, best: BestHit): Hit | null {
  if (best.distance === Infinity) return null;
  const along = (axis: 0 | 1 | 2) => from[axis] + toward[axis] * best.distance;
  return { ...best, point: [along(0), along(1), along(2)] };
}

export const castRay = (solids: Iterable<PlacedSolid>, ray: Ray): Hit | null => toHit(ray, nearestHit(solids, ray));

/**
 * 빛줄기가 지나가는 32mm 칸을 가까운 것부터 차례로 본다. 50,000개를 매번 다 보지 않는다.
 * 맞은 곳은 그 브릭이 든 칸 안에 있으므로, 지금 칸을 나가기 전에 맞았으면 더 볼 필요가 없다
 */
function walkCells(names: Iterable<string>, ray: Ray, visit: (cell: string, leaving: number) => boolean) {
  let [lowX, highX, lowZ, highZ] = [Infinity, -Infinity, Infinity, -Infinity];
  for (const name of names) {
    const [x = 0, z = 0] = name.split(',').map(Number);
    [lowX, highX, lowZ, highZ] = [Math.min(lowX, x), Math.max(highX, x), Math.min(lowZ, z), Math.max(highZ, z)];
  }
  if (lowX > highX) return;
  const { from, toward } = ray;
  const span = (axis: 0 | 2, low: number, high: number): [number, number] => {
    const speed = toward[axis];
    const [near, far] = [low * CELL, (high + 1) * CELL];
    if (speed === 0) return from[axis] >= near && from[axis] <= far ? [-Infinity, Infinity] : [Infinity, -Infinity];
    const [a, b] = [(near - from[axis]) / speed, (far - from[axis]) / speed];
    return [Math.min(a, b), Math.max(a, b)];
  };
  const [enterX, leaveX] = span(0, lowX, highX);
  const [enterZ, leaveZ] = span(2, lowZ, highZ);
  const enter = Math.max(0, enterX, enterZ);
  const leave = Math.min(leaveX, leaveZ);
  if (enter > leave) return;
  const start = (axis: 0 | 2) => from[axis] + toward[axis] * enter;
  let [cellX, cellZ] = [Math.floor(start(0) / CELL), Math.floor(start(2) / CELL)];
  cellX = Math.min(highX, Math.max(lowX, cellX));
  cellZ = Math.min(highZ, Math.max(lowZ, cellZ));
  const stepOf = (axis: 0 | 2) => Math.sign(toward[axis]);
  const [stepX, stepZ] = [stepOf(0), stepOf(2)];
  const nextEdge = (axis: 0 | 2, cell: number, step: number) =>
    step === 0 ? Infinity : ((step > 0 ? cell + 1 : cell) * CELL - from[axis]) / toward[axis];
  let [edgeX, edgeZ] = [nextEdge(0, cellX, stepX), nextEdge(2, cellZ, stepZ)];
  const [deltaX, deltaZ] = [
    stepX === 0 ? Infinity : CELL / Math.abs(toward[0]),
    stepZ === 0 ? Infinity : CELL / Math.abs(toward[2]),
  ];
  while (cellX >= lowX && cellX <= highX && cellZ >= lowZ && cellZ <= highZ) {
    const leaving = Math.min(edgeX, edgeZ, leave);
    if (visit(`${cellX},${cellZ}`, leaving)) return;
    if (leaving >= leave) return;
    if (edgeX < edgeZ) {
      cellX += stepX;
      edgeX += deltaX;
    } else {
      cellZ += stepZ;
      edgeZ += deltaZ;
    }
  }
}

export interface WorldRules {
  /** 이 브릭에 붙일 수 있는지. 지난 단계를 볼 때 뒤 단계의 브릭, 숨긴 섹션의 브릭은 받침이 아니다 */
  canHold: (key: number) => boolean;
  isHidden: (key: number) => boolean;
}

/** 들어가지 않는 까닭 */
export type Refusal = 'overlap' | 'hidden' | 'later' | 'floating';

const OPEN_RULES: WorldRules = { canHold: () => true, isHidden: () => false };

export type BuildWorld = ReturnType<typeof createWorld>;

interface WorldOptions {
  /**
   * 바닥이 있는 장면. 바닥판은 바닥에 놓이고, 나머지는 바닥판에서 이어져 있어야 한다.
   * 덩어리 장면은 바닥이 없다. 첫 브릭은 어디에나 놓이고, 나머지는 가장 먼저 놓은 브릭에서 이어져 있어야 한다
   */
  hasFloor: boolean;
}

/** 놓인 브릭이 서로 어떻게 붙어 있는지 안다. 그리는 것은 모른다 */
export function createWorld({ hasFloor }: WorldOptions = { hasFloor: true }) {
  let rules = OPEN_RULES;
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
    const result = meetOrBlock(candidate, without);
    return 'blocker' in result ? null : result.met;
  };
  const meetOrBlock = (
    candidate: Solid,
    without?: number,
  ): { met: { key: number; contact: Contact }[] } | { blocker: number | null } => {
    if (hasFloor && candidate.bounds.low[1] < 0) return { blocker: null };
    const met: { key: number; contact: Contact }[] = [];
    for (const solid of near(candidate.bounds)) {
      if (solid.brick.key === without) continue;
      const contact = touch(candidate, solid);
      if (!contact) return { blocker: solid.brick.key };
      if (contact.coveredA.length + contact.coveredB.length > 0) met.push({ key: solid.brick.key, contact });
    }
    return { met };
  };
  /** 덩어리 장면에서 받침이 되는 첫 브릭. 가장 먼저 놓은 것이다 */
  const anchorOf = (without?: number): number | undefined => {
    let anchor: number | undefined;
    for (const key of solids.keys()) if (key !== without && (anchor === undefined || key < anchor)) anchor = key;
    return anchor;
  };

  const neighborsOf = (key: number) =>
    [...(contacts.get(key) ?? [])].flatMap(([other, { isJoined }]) => (isJoined ? [other] : []));

  /** 바닥판이나 첫 브릭에서 이어져 있는 브릭을 모두 찾는다 */
  const supported = (without?: number): Set<number> => {
    const reached = new Set<number>();
    if (hasFloor) {
      for (const [key, { isGround }] of solids) if (isGround && key !== without) reached.add(key);
    } else {
      const anchor = anchorOf(without);
      if (anchor !== undefined) reached.add(anchor);
    }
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

  /** 놓을 수 있으면 null, 아니면 그 까닭 */
  const refuse = (candidate: Solid<BrickDraft>, without?: number): Refusal | null => {
    const result = meetOrBlock(candidate, without);
    if ('blocker' in result) {
      return result.blocker !== null && rules.isHidden(result.blocker) ? 'hidden' : 'overlap';
    }
    const isAlone = !hasFloor && anchorOf(without) === undefined;
    if (isAlone) return null;
    if (hasFloor && candidate.isGround) return candidate.bounds.low[1] === 0 ? null : 'floating';
    const joined = result.met.filter(({ contact }) => contact.isJoined);
    if (joined.some(({ key }) => rules.canHold(key))) return null;
    if (joined.some(({ key }) => rules.isHidden(key))) return 'hidden';
    return joined.length > 0 ? 'later' : 'floating';
  };

  return {
    solids: solids as ReadonlyMap<number, PlacedSolid>,
    add,
    remove,
    near,
    neighborsOf,
    hasFloor,
    setRules(next: WorldRules | null) {
      rules = next ?? OPEN_RULES;
    },
    /** 덩어리 장면의 첫 브릭. 바닥 격자가 이 브릭 밑을 따라간다 */
    anchor: () => anchorOf(),
    refuse,
    /** 바닥판은 바닥에 닿기만 하면 되고, 나머지는 하나 이상 맞물려야 한다 */
    canPlace(candidate: Solid<BrickDraft>, without?: number): boolean {
      return refuse(candidate, without) === null;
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
    /** 보이고 붙일 수 있는 브릭만 맞힌다 */
    castRay(ray: Ray): Hit | null {
      let best = NO_HIT;
      const seen = new Set<number>();
      walkCells(cells.keys(), ray, (name, leaving) => {
        const fresh = [...(cells.get(name) ?? [])].flatMap((key) => {
          if (seen.has(key) || !rules.canHold(key)) return [];
          seen.add(key);
          return solids.get(key) ?? [];
        });
        best = nearestHit(fresh, ray, best);
        return best.distance <= leaving;
      });
      return toHit(ray, best);
    },
  };
}
