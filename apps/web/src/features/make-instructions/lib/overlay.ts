import { boundsOfBoxes, type Box, type Projector, type Steps } from '@/entities/brick';

export type Point = readonly [x: number, y: number];

/** 그림 위에 겹쳐 그리는 것. 끼우는 덩어리의 윤곽과 화살표 */
export interface Overlay {
  outlines: Point[][];
  arrows: { from: Point; to: Point }[];
}

/** 장면에 놓인 덩어리 하나. body 는 덩어리 안 브릭들의 몸이다 */
export interface Insert {
  body: readonly Box[];
  /** 끼울 때 덩어리가 움직이는 쪽. 길이 1 */
  toward: Steps;
}

/** 덩어리와 화살표 사이의 틈. 스터드 하나 높이(3.2mm)쯤이다 */
const ARROW_GAP = 80;
/** 화살표 몸의 길이. 2스터드보다 짧으면 방향이 잘 안 보인다 */
const SHORTEST_ARROW = 400;

const cornersOf = ({ low, high }: Box): Steps[] =>
  [low[0], high[0]].flatMap((x) => [low[1], high[1]].flatMap((y) => [low[2], high[2]].map((z): Steps => [x, y, z])));

const cross = (origin: Point, a: Point, b: Point) =>
  (a[0] - origin[0]) * (b[1] - origin[1]) - (a[1] - origin[1]) * (b[0] - origin[0]);

/** 점들을 감싸는 볼록 다각형 */
export function convexHull(points: readonly Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  if (sorted.length < 3) return sorted;
  const half = (list: readonly Point[]) => {
    const hull: Point[] = [];
    for (const point of list) {
      while (hull.length >= 2 && cross(hull[hull.length - 2] as Point, hull[hull.length - 1] as Point, point) <= 0)
        hull.pop();
      hull.push(point);
    }
    hull.pop();
    return hull;
  };
  return [...half(sorted), ...half([...sorted].reverse())];
}

/** 브릭 몸들을 그림에 비춘 윤곽 */
export const outlineOf = (body: readonly Box[], project: Projector): Point[] =>
  convexHull(body.flatMap(cornersOf).map(project));

const AXES = [0, 1, 2] as const;
const stepsOf = (valueAt: (axis: 0 | 1 | 2) => number): Steps => [valueAt(0), valueAt(1), valueAt(2)];

/** 끼우는 쪽 반대편 바깥에서 덩어리 쪽으로 오는 화살표. 장면의 좌표로 준다 */
export function arrowOf({ body, toward }: Insert): { from: Steps; to: Steps } {
  const { low, high } = boundsOfBoxes(body);
  const middle = stepsOf((axis) => (low[axis] + high[axis]) / 2);
  const reach = AXES.reduce((sum: number, axis) => sum + (Math.abs(toward[axis]) * (high[axis] - low[axis])) / 2, 0);
  const length = Math.max(SHORTEST_ARROW, reach * 2);
  const along = (distance: number) => stepsOf((axis) => middle[axis] - toward[axis] * distance);
  return { from: along(reach + ARROW_GAP + length), to: along(reach + ARROW_GAP) };
}

export function overlayOf(inserts: readonly Insert[], project: Projector): Overlay {
  return {
    outlines: inserts.map(({ body }) => outlineOf(body, project)),
    arrows: inserts.map((insert) => {
      const { from, to } = arrowOf(insert);
      return { from: project(from), to: project(to) };
    }),
  };
}

/** 새 브릭들이 그림에서 차지하는 네모. 작은 창이 그것을 가리는지 볼 때 쓴다 */
export function screenBoxOf(
  body: readonly Box[],
  project: Projector,
): { left: number; top: number; right: number; bottom: number } | null {
  if (body.length === 0) return null;
  const points = body.flatMap(cornersOf).map(project);
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return { left: Math.min(...xs), top: Math.min(...ys), right: Math.max(...xs), bottom: Math.max(...ys) };
}
