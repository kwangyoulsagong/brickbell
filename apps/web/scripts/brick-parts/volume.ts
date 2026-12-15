import type { Point, Stud, Triangle } from '../ldraw/ldraw.ts';
import { FACINGS, turnToView, VIEWS, type Axis } from './facing.ts';
import type { Socket } from './sockets.ts';

/** 1.6mm. 벽의 두께이고, 브릭의 폭과 높이가 모두 이것으로 나누어떨어진다 */
const VOXEL = 4;
/** 칸 한가운데가 면이나 모서리에 정확히 걸리면 안팎을 가를 수 없다. 축마다 다르게 비껴 본다 */
const NUDGE: Point = [0.137, 0.173, 0.111];
/** 받는 자리 위로 이만큼까지는 속이 빈 브릭으로 본다 */
const DEEPEST_CAVITY = 24;
const STUD_REACH = 8;
const STUD_RADIUS = 6.5;
const STUD_HEIGHT = 4;
/** 스터드와 바깥이 들어갈 자리 */
const MARGIN_CELLS = 2;

export interface Box {
  low: Point;
  high: Point;
}

interface Grid {
  size: readonly [number, number, number];
  filled: Uint8Array;
  indexOf: (x: number, y: number, z: number) => number;
}

type Cell = [number, number, number];

const cellsIn = (grid: Grid): Cell[] => {
  const cells: Cell[] = [];
  for (let x = 0; x < grid.size[0]; x++)
    for (let y = 0; y < grid.size[1]; y++) for (let z = 0; z < grid.size[2]; z++) cells.push([x, y, z]);
  return cells;
};

/** 칸과 칸 사이를 면이 막는지 축마다 적는다 */
function findWalls(triangles: readonly Triangle[], low: Point, grid: Grid): Uint8Array[] {
  return ([0, 1, 2] as const).map((axis) => {
    const view = VIEWS[axis * 2];
    const walls = new Uint8Array(grid.filled.length);
    if (!view) return walls;
    const { across, along } = view;
    // 면의 이음새를 지나는 칸이 새지 않게 아주 조금 넓게 본다
    const slack = 1e-6;
    for (const [a, b, c] of turnToView(triangles, view)) {
      const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      if (Math.abs(area) < 1e-9) continue;
      const cellOf = (value: number, of: Axis) => (value - low[of] - NUDGE[of]) / VOXEL - 0.5;
      const first = (value: number, of: Axis) => Math.max(0, Math.ceil(cellOf(value, of) - slack));
      const last = (value: number, of: Axis) => Math.min(grid.size[of] - 1, Math.floor(cellOf(value, of) + slack));
      const toX = last(Math.max(a[0], b[0], c[0]), across);
      const toY = last(Math.max(a[1], b[1], c[1]), along);
      for (let x = first(Math.min(a[0], b[0], c[0]), across); x <= toX; x++) {
        for (let y = first(Math.min(a[1], b[1], c[1]), along); y <= toY; y++) {
          const px = low[across] + (x + 0.5) * VOXEL + NUDGE[across];
          const py = low[along] + (y + 0.5) * VOXEL + NUDGE[along];
          const second = ((px - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (py - a[1])) / area;
          const third = ((b[0] - a[0]) * (py - a[1]) - (px - a[0]) * (b[1] - a[1])) / area;
          if (second < -slack || third < -slack || second + third > 1 + slack) continue;
          const height = a[2] + (b[2] - a[2]) * second + (c[2] - a[2]) * third;
          const step = Math.floor(cellOf(height, axis));
          if (step < 0 || step >= grid.size[axis] - 1) continue;
          const cell: Cell = [0, 0, 0];
          cell[across] = x;
          cell[along] = y;
          cell[axis] = step;
          walls[grid.indexOf(...cell)] = 1;
        }
      }
    }
    return walls;
  });
}

/** 바깥에서 물을 부어 닿지 않는 칸이 몸속이다 */
function fillInside(grid: Grid, walls: readonly Uint8Array[]): void {
  const isOutside = new Uint8Array(grid.filled.length);
  const queue: Cell[] = [];
  const visit = (x: number, y: number, z: number) => {
    const index = grid.indexOf(x, y, z);
    if (isOutside[index]) return;
    isOutside[index] = 1;
    queue.push([x, y, z]);
  };
  // 격자는 부품보다 한 칸씩 크다. 구석은 늘 바깥이다
  visit(0, 0, 0);
  for (let cell = queue.pop(); cell; cell = queue.pop()) {
    for (const axis of [0, 1, 2] as const) {
      const before: Cell = [...cell];
      before[axis] -= 1;
      const after: Cell = [...cell];
      after[axis] += 1;
      if (before[axis] >= 0 && !walls[axis]?.[grid.indexOf(...before)]) visit(...before);
      if (after[axis] < grid.size[axis] && !walls[axis]?.[grid.indexOf(...cell)]) visit(...after);
    }
  }
  isOutside.forEach((outside, index) => (grid.filled[index] = outside ? 0 : 1));
}

/** 브릭 밑의 빈 곳도 몸으로 친다. 스터드만 들어갈 수 있고 다른 브릭은 들어갈 수 없다 */
function fillCavities(grid: Grid, low: Point, sockets: readonly Socket[]): void {
  const cavities: number[] = [];
  for (const { at, facing } of sockets) {
    const view = VIEWS[facing];
    if (!view) continue;
    const { across, along, depth, sign } = view;
    const cellOf = (value: number, axis: Axis) => (value - low[axis]) / VOXEL;
    const mouth = sign > 0 ? Math.ceil(cellOf(at[depth], depth)) - 1 : Math.floor(cellOf(at[depth], depth));
    const range = (axis: Axis) => [
      Math.max(0, Math.ceil(cellOf(at[axis] - STUD_REACH, axis) - 0.5)),
      Math.min(grid.size[axis] - 1, Math.floor(cellOf(at[axis] + STUD_REACH, axis) - 0.5)),
    ];
    const [[fromX = 0, toX = 0], [fromY = 0, toY = 0]] = [range(across), range(along)];
    for (let x = fromX; x <= toX; x++) {
      for (let y = fromY; y <= toY; y++) {
        const walked: number[] = [];
        for (let step = 0; step < DEEPEST_CAVITY; step++) {
          const cell: Cell = [0, 0, 0];
          cell[across] = x;
          cell[along] = y;
          cell[depth] = mouth - sign * step;
          if (cell[depth] < 0 || cell[depth] >= grid.size[depth]) break;
          const index = grid.indexOf(...cell);
          if (grid.filled[index]) {
            cavities.push(...walked);
            break;
          }
          walked.push(index);
        }
      }
    }
  }
  for (const index of cavities) grid.filled[index] = 1;
}

/** 붙어 있는 칸을 큰 상자로 묶는다. 겹치는지 볼 때 비교할 것이 줄어든다 */
function mergeCells(grid: Grid, low: Point, bounds: Box): Box[] {
  const left = grid.filled.slice();
  const isFilled = (from: Cell, to: Cell) => {
    for (let x = from[0]; x <= to[0]; x++)
      for (let y = from[1]; y <= to[1]; y++)
        for (let z = from[2]; z <= to[2]; z++) if (!left[grid.indexOf(x, y, z)]) return false;
    return true;
  };
  const boxes: Box[] = [];
  for (const from of cellsIn(grid)) {
    if (!left[grid.indexOf(...from)]) continue;
    const to: Cell = [...from];
    for (const axis of [0, 2, 1] as const) {
      while (to[axis] + 1 < grid.size[axis]) {
        const [start, end]: [Cell, Cell] = [[...from], [...to]];
        start[axis] = to[axis] + 1;
        end[axis] = to[axis] + 1;
        if (!isFilled(start, end)) break;
        to[axis] += 1;
      }
    }
    for (let x = from[0]; x <= to[0]; x++)
      for (let y = from[1]; y <= to[1]; y++) for (let z = from[2]; z <= to[2]; z++) left[grid.indexOf(x, y, z)] = 0;
    const edge = (axis: Axis, cell: number) =>
      Math.max(bounds.low[axis], Math.min(bounds.high[axis], low[axis] + cell * VOXEL));
    boxes.push({
      low: [edge(0, from[0]), edge(1, from[1]), edge(2, from[2])],
      high: [edge(0, to[0] + 1), edge(1, to[1] + 1), edge(2, to[2] + 1)],
    });
  }
  return boxes;
}

/** 속이 뚫린 스터드는 몸과 이어져 있어서 함께 채운 다음 스터드만 도로 비운다 */
function emptyStuds(grid: Grid, low: Point, studs: readonly Stud[]): void {
  for (const { at, direction } of studs) {
    const from = at.map((value, axis) => Math.floor((value - STUD_REACH - (low[axis] ?? 0)) / VOXEL));
    const to = at.map((value, axis) => Math.ceil((value + STUD_REACH - (low[axis] ?? 0)) / VOXEL));
    for (let x = Math.max(0, from[0] ?? 0); x <= Math.min(grid.size[0] - 1, to[0] ?? 0); x++)
      for (let y = Math.max(0, from[1] ?? 0); y <= Math.min(grid.size[1] - 1, to[1] ?? 0); y++)
        for (let z = Math.max(0, from[2] ?? 0); z <= Math.min(grid.size[2] - 1, to[2] ?? 0); z++) {
          const away = [x, y, z].map(
            (cell, axis) => (low[axis] ?? 0) + (cell + 0.5) * VOXEL - (at[axis] ?? 0),
          ) as unknown as Point;
          const height = away[0] * direction[0] + away[1] * direction[1] + away[2] * direction[2];
          const isInStud = Math.hypot(...away) ** 2 - height ** 2 < STUD_RADIUS ** 2;
          if (height > 0 && height < STUD_HEIGHT && isInStud) grid.filled[grid.indexOf(x, y, z)] = 0;
        }
  }
}

/** 스터드가 나오는 면과 받는 자리의 입구가 칸의 경계에 오게 한다. 그래야 붙은 브릭끼리 딱 닿는다 */
function gridStart(bounds: Box, studs: readonly Stud[], sockets: readonly Socket[], axis: Axis): number {
  const stud = studs.find(({ direction }) => Math.abs(direction[axis]) > 0.999);
  const socket = sockets.find(({ facing, grips }) => grips && VIEWS[facing]?.depth === axis);
  const plane = (stud ?? socket)?.at[axis] ?? bounds.low[axis];
  const cells = Math.ceil((plane - bounds.low[axis]) / VOXEL - 1e-6);
  return plane - (cells + MARGIN_CELLS) * VOXEL;
}

export interface Solid {
  /** 스터드까지 모두 들어 있는 모양 */
  triangles: readonly Triangle[];
  /** 스터드를 뺀 크기 */
  bounds: Box;
  studs: readonly Stud[];
  sockets: readonly Socket[];
}

/** 부품의 몸이 차지하는 곳. 스터드는 빼고 준다 */
export function findBody({ triangles, bounds, studs, sockets }: Solid): Box[] {
  const low: Point = [
    gridStart(bounds, studs, sockets, 0),
    gridStart(bounds, studs, sockets, 1),
    gridStart(bounds, studs, sockets, 2),
  ];
  const count = (axis: Axis) => Math.ceil((bounds.high[axis] - low[axis]) / VOXEL - 1e-6) + MARGIN_CELLS;
  const size = [count(0), count(1), count(2)] as const;
  const grid: Grid = {
    size,
    filled: new Uint8Array(size[0] * size[1] * size[2]),
    indexOf: (x, y, z) => (x * size[1] + y) * size[2] + z,
  };
  fillInside(grid, findWalls(triangles, low, grid));
  emptyStuds(grid, low, studs);
  fillCavities(
    grid,
    low,
    sockets.filter(({ grips }) => grips),
  );
  return mergeCells(grid, low, bounds);
}

const STUD_HALF_WIDTH = 4;

/** 스터드가 들어가도 되는 자리인데 몸으로 친 칸과 겹치는 것만 남긴다. 나머지는 적지 않아도 막히지 않는다 */
export function isInsideBody({ at, facing }: Socket, body: readonly Box[]): boolean {
  const out = FACINGS[facing];
  if (!out) return false;
  return body.some(({ low, high }) =>
    ([0, 1, 2] as const).every((axis) => {
      const inner = at[axis] - out[axis] * STUD_HEIGHT;
      const spread = out[axis] === 0 ? STUD_HALF_WIDTH : 0;
      return Math.max(at[axis], inner) + spread > low[axis] && Math.min(at[axis], inner) - spread < high[axis];
    }),
  );
}
