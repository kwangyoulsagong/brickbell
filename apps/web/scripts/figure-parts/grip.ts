import type { Bar, Point, Triangle } from './ldraw.ts';

/** 사람이 정한 쥐는 자리. at 은 LDraw 좌표, turn 은 도 단위로 x · y · z 순서로 돌린다 */
export interface Grip {
  at?: Point;
  turn?: Point;
}

/** 손 높이가 49LDU 다. 이보다 길게 내려오면 바닥을 뚫는다 */
const LONGEST_BELOW_HAND = 46;
/** 이보다 짧은 막대는 손가락이 걸리지 않는다 */
const SHORTEST_BAR = 3;
const DEGREE = Math.PI / 180;

const subtract = (a: Point, b: Point): Point => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: Point, b: Point) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const along = (origin: Point, direction: Point, distance: number): Point => [
  origin[0] + direction[0] * distance,
  origin[1] + direction[1] * distance,
  origin[2] + direction[2] * distance,
];

/** LDraw 는 아래가 +y, 앞이 -z 다. 화면은 위가 +y, 앞이 +z 다 */
export const toScreenAxes = ([x, y, z]: Point): Point => [x, -y, -z];

export function turnPoint([x, y, z]: Point, [turnX, turnY, turnZ]: Point): Point {
  const spin = (a: number, b: number, degree: number): [number, number] => {
    const [cosine, sine] = [Math.cos(degree * DEGREE), Math.sin(degree * DEGREE)];
    return [a * cosine - b * sine, a * sine + b * cosine];
  };
  const [y1, z1] = spin(y, z, turnX);
  const [z2, x2] = spin(z1, x, turnY);
  const [x3, y3] = spin(x2, y1, turnZ);
  return [x3, y3, z2];
}

/** 막대가 위를 보게 세우는 각도. 축에 나란한 막대만 있어서 한 번만 돌리면 된다 */
function standUp([x, y, z]: Point): Point {
  if (Math.abs(y) >= Math.max(Math.abs(x), Math.abs(z))) return y >= 0 ? [0, 0, 0] : [0, 0, 180];
  if (Math.abs(z) >= Math.abs(x)) return [z >= 0 ? -90 : 90, 0, 0];
  return [0, 0, x >= 0 ? 90 : -90];
}

const barLength = ({ start, end }: Bar) => Math.hypot(...subtract(end, start));

/** 원통 여러 개로 이어 붙인 손잡이가 많다. 한 줄에 놓인 것을 막대 하나로 본다 */
function joinBars(bars: Bar[]): Bar[] {
  const joined: Bar[] = [];
  for (const bar of [...bars].sort((a, b) => barLength(b) - barLength(a))) {
    const isInside = joined.some((longer) => {
      const direction = subtract(longer.end, longer.start);
      const unit = direction.map((value) => value / barLength(longer)) as unknown as Point;
      const offset = subtract(bar.start, longer.start);
      const distance = dot(offset, unit);
      return Math.hypot(...subtract(offset, along([0, 0, 0], unit, distance))) < 0.5;
    });
    if (!isInside) joined.push(bar);
  }
  return joined;
}

/** 가장 긴 막대를 쥔다. 무거운 쪽이 위로 가고, 긴 물건은 바닥에 닿지 않을 만큼 아래를 쥔다 */
export function findGrip(triangles: Triangle[], bars: Bar[]): Required<Grip> | null {
  const [bar] = joinBars(bars.filter((candidate) => barLength(candidate) >= SHORTEST_BAR));
  if (!bar) return null;

  const length = barLength(bar);
  const direction = subtract(bar.end, bar.start).map((value) => value / length) as unknown as Point;
  const heights = triangles.flat().map((point) => dot(subtract(point, bar.start), direction));
  const lowest = heights.reduce((a, b) => Math.min(a, b));
  const highest = heights.reduce((a, b) => Math.max(a, b));
  const isUpright = highest - length / 2 >= length / 2 - lowest;
  const below = isUpright ? length / 2 - lowest : highest - length / 2;
  const slide = Math.min(Math.max(0, below - LONGEST_BELOW_HAND), length / 2);
  const at = along(bar.start, direction, length / 2 - (isUpright ? slide : -slide));
  const up = toScreenAxes(isUpright ? direction : [-direction[0], -direction[1], -direction[2]]);

  return { at, turn: standUp(up) };
}

export function placeInHand(point: Point, grip: Grip): Point {
  return turnPoint(toScreenAxes(subtract(point, grip.at ?? [0, 0, 0])), grip.turn ?? [0, 0, 0]);
}
