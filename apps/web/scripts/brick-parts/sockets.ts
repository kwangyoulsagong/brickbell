import type { Point, Triangle } from '../ldraw/ldraw.ts';
import { boundsOf, fromView, turnToView, VIEWS, type View } from './facing.ts';

export interface Socket {
  at: Point;
  facing: number;
  /** 벽이나 기둥이 스터드를 물고 있다. false 면 들어가기만 하고 붙지 않는다 */
  grips: boolean;
}

type Segment = readonly [x1: number, y1: number, x2: number, y2: number];

const HALF_PITCH = 10;
const CELL = 20;
/** 스터드 반지름은 6LDU 다. 이보다 안쪽에 벽이 있으면 스터드가 들어가지 않는다 */
const BLOCKED_WITHIN = 5.3;
const GRIPS_WITHIN = 6.9;
/** 이보다 넓게 트여 있으면 스터드가 옆으로 빠진다. 200도 */
const WIDEST_GAP = 3.5;
/** 스터드의 가운데 높이에서 벽을 본다 */
const PROBE_DEPTH = 2;
/** 입구 바로 안쪽에도 벽이 있어야 한다 */
const RIM_DEPTH = 0.3;
const SMALLEST_RIM = 8;

/** 바깥을 보는 평평한 면이 있는 깊이. 받는 자리의 입구는 늘 이 중 하나다 */
function rimDepths(triangles: readonly Triangle[]): number[] {
  const areas = new Map<number, number>();
  for (const [a, b, c] of triangles) {
    if (Math.abs(a[2] - b[2]) > 0.05 || Math.abs(a[2] - c[2]) > 0.05) continue;
    const area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
    const depth = Math.round(a[2] * 2) / 2;
    areas.set(depth, (areas.get(depth) ?? 0) + area);
  }
  return [...areas]
    .filter(([, area]) => area >= SMALLEST_RIM)
    .map(([depth]) => depth)
    .sort((a, b) => b - a);
}

const cellKey = (x: number, y: number) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)}`;

/** 한 깊이에서 자른 단면의 선. 가까운 것만 보게 칸으로 나눈다 */
function sliceAt(triangles: readonly Triangle[], depth: number): Map<string, Segment[]> {
  const cells = new Map<string, Segment[]>();
  for (const triangle of triangles) {
    const ends: number[] = [];
    for (let corner = 0; corner < 3; corner++) {
      const [from, to] = [triangle[corner], triangle[(corner + 1) % 3]];
      if (!from || !to || from[2] >= depth === to[2] >= depth) continue;
      const part = (depth - from[2]) / (to[2] - from[2]);
      ends.push(from[0] + (to[0] - from[0]) * part, from[1] + (to[1] - from[1]) * part);
    }
    const [x1, y1, x2, y2] = ends;
    if (x1 === undefined || y1 === undefined || x2 === undefined || y2 === undefined) continue;
    const reach = GRIPS_WITHIN + 0.1;
    for (let x = Math.floor((Math.min(x1, x2) - reach) / CELL); x <= (Math.max(x1, x2) + reach) / CELL; x++) {
      for (let y = Math.floor((Math.min(y1, y2) - reach) / CELL); y <= (Math.max(y1, y2) + reach) / CELL; y++) {
        const key = `${x},${y}`;
        const known = cells.get(key);
        if (known) known.push([x1, y1, x2, y2]);
        else cells.set(key, [[x1, y1, x2, y2]]);
      }
    }
  }
  return cells;
}

/** 스터드를 세웠을 때 닿는 벽을 본다. 막히면 null, 아니면 물고 있는지 */
function probe(x: number, y: number, walls: readonly Segment[]): { grips: boolean } | null {
  const angles: number[] = [];
  for (const [x1, y1, x2, y2] of walls) {
    const [dx, dy] = [x2 - x1, y2 - y1];
    const part = Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / (dx * dx + dy * dy || 1e-9)));
    const [toX, toY] = [x1 + dx * part - x, y1 + dy * part - y];
    const distance = Math.hypot(toX, toY);
    if (distance < BLOCKED_WITHIN) return null;
    if (distance < GRIPS_WITHIN) angles.push(Math.atan2(toY, toX));
  }
  const [first, ...rest] = angles.sort((a, b) => a - b);
  const last = rest.at(-1);
  if (first === undefined || last === undefined) return { grips: false };
  let gap = first + Math.PI * 2 - last;
  let before = first;
  for (const angle of rest) {
    gap = Math.max(gap, angle - before);
    before = angle;
  }
  return { grips: gap <= WIDEST_GAP };
}

/** 스터드 하나가 지나는 길. 면과 면 사이의 금을 지나지 않게 조금씩 비껴 본다 */
const PATH: readonly (readonly [number, number])[] = [
  [0.37, 0.21],
  [-0.37, -0.21],
  [3.3, 3.1],
  [-3.3, 3.1],
  [3.3, -3.1],
  [-3.3, -3.1],
];

/** 입구 바깥쪽에 다른 면이 가로막고 있거나, 자리 자체가 속이 찬 곳이면 들어오지 못한다 */
const isReachable = (x: number, y: number, depth: number, triangles: readonly Triangle[]) =>
  PATH.every(([dx, dy]) => isOpenAt(x + dx, y + dy, depth, triangles));

function isOpenAt(px: number, py: number, depth: number, triangles: readonly Triangle[]): boolean {
  for (const [a, b, c] of triangles) {
    if (Math.max(a[2], b[2], c[2]) < depth) continue;
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (area === 0) continue;
    const second = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area;
    const third = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area;
    if (second < 0 || third < 0 || second + third > 1) continue;
    if (a[2] + (b[2] - a[2]) * second + (c[2] - a[2]) * third > depth) return false;
  }
  return true;
}

function findInView(triangles: readonly Triangle[], view: View): Socket[] {
  const turned = turnToView(triangles, view);
  const { low, high } = boundsOf(turned);
  const found = new Map<string, Socket>();

  for (const rim of rimDepths(turned)) {
    const depth = rim - PROBE_DEPTH;
    const walls = sliceAt(turned, depth);
    const rimWalls = sliceAt(turned, rim - RIM_DEPTH);
    for (let x = Math.ceil(low[0] / HALF_PITCH) * HALF_PITCH; x <= high[0]; x += HALF_PITCH) {
      for (let y = Math.ceil(low[1] / HALF_PITCH) * HALF_PITCH; y <= high[1]; y += HALF_PITCH) {
        const key = `${x},${y}`;
        if (found.get(key)?.grips) continue;
        const fit = probe(x, y, walls.get(cellKey(x, y)) ?? []);
        if (!fit || (!fit.grips && found.has(key)) || !isReachable(x, y, depth, turned)) continue;
        // 바퀴 축처럼 밑면보다 더 나온 것이 있으면, 벽이 시작되는 면이 입구다
        const grips = fit.grips && (probe(x, y, rimWalls.get(cellKey(x, y)) ?? [])?.grips ?? false);
        found.set(key, { at: fromView(view, x, y, rim), facing: view.facing, grips });
      }
    }
  }
  return [...found.values()];
}

/**
 * 다른 브릭의 스터드가 들어오는 자리를 모양에서 찾는다.
 * 스터드를 넣었을 때 벽과 기둥에 닿고, 들어오는 길이 막히지 않은 곳이다.
 */
export function findSockets(triangles: readonly Triangle[]): Socket[] {
  return VIEWS.flatMap((view) => findInView(triangles, view));
}
