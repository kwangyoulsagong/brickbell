import type { Point, Triangle } from '../ldraw/ldraw.ts';

/** 화면 축의 여섯 방향. 파일에는 이 순서의 번호로 적는다. 브라우저의 entities/brick/lib/facing 과 짝이다 */
export const FACINGS: readonly Point[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];

export type Axis = 0 | 1 | 2;

/** 보는 방향을 깊이로, 나머지 둘을 가로세로로 삼는다 */
export interface View {
  facing: number;
  across: Axis;
  along: Axis;
  depth: Axis;
  sign: 1 | -1;
}

export const VIEWS: readonly View[] = FACINGS.map((_, facing) => {
  const depth = Math.floor(facing / 2) as Axis;
  return {
    facing,
    depth,
    across: ((depth + 1) % 3) as Axis,
    along: ((depth + 2) % 3) as Axis,
    sign: facing % 2 === 0 ? 1 : -1,
  };
});

/** 바깥쪽이 큰 값이 되게 축을 바꾼다 */
export const turnToView = (triangles: readonly Triangle[], { across, along, depth, sign }: View): Triangle[] =>
  triangles.map(([a, b, c]) => {
    const turn = (point: Point): Point => [point[across], point[along], point[depth] * sign];
    return [turn(a), turn(b), turn(c)];
  });

export function fromView({ across, along, depth, sign }: View, x: number, y: number, z: number): Point {
  const point: [number, number, number] = [0, 0, 0];
  point[across] = x;
  point[along] = y;
  point[depth] = z * sign;
  return point;
}

export function boundsOf(triangles: readonly Triangle[]): { low: Point; high: Point } {
  const low: [number, number, number] = [Infinity, Infinity, Infinity];
  const high: [number, number, number] = [-Infinity, -Infinity, -Infinity];
  for (const triangle of triangles) {
    for (const point of triangle) {
      for (const axis of [0, 1, 2] as const) {
        low[axis] = Math.min(low[axis], point[axis]);
        high[axis] = Math.max(high[axis], point[axis]);
      }
    }
  }
  return { low, high };
}
