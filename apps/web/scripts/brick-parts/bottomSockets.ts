import type { Triangle } from '../ldraw/ldraw.ts';
import { boundsOf } from './facing.ts';
import type { Socket } from './sockets.ts';

const PITCH = 20;
const DOWN = 3;
/** 밑면에서 이만큼 안에 천장이 있으면 스터드가 들어갈 칸이다 */
const DEEPEST_CEILING = 24;

/** 밑면에 관이 없는 부품. 바닥에 닿는 칸마다 자리를 하나씩 만든다 */
export function bottomSockets(triangles: readonly Triangle[]): Socket[] {
  const { low, high } = boundsOf(triangles);
  const centers = (axis: 0 | 2) => {
    const count = Math.max(1, Math.round((high[axis] - low[axis]) / PITCH));
    const middle = (low[axis] + high[axis]) / 2;
    return Array.from({ length: count }, (_, index) => middle + (index - (count - 1) / 2) * PITCH);
  };
  const hasCeiling = (x: number, z: number) =>
    triangles.some(([a, b, c]) => {
      const area = (b[0] - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (b[2] - a[2]);
      if (Math.abs(area) < 1e-9) return false;
      const second = ((x - a[0]) * (c[2] - a[2]) - (c[0] - a[0]) * (z - a[2])) / area;
      const third = ((b[0] - a[0]) * (z - a[2]) - (x - a[0]) * (b[2] - a[2])) / area;
      if (second < 0 || third < 0 || second + third > 1) return false;
      return a[1] + (b[1] - a[1]) * second + (c[1] - a[1]) * third <= low[1] + DEEPEST_CEILING;
    });
  return centers(0).flatMap((x) =>
    centers(2)
      .filter((z) => hasCeiling(x + 0.37, z + 0.21))
      .map((z): Socket => ({ at: [x, low[1], z], facing: DOWN, grips: true })),
  );
}
