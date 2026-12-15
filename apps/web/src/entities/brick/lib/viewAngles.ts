import type { Box } from './brickFile';
import type { Ray } from './buildWorld';
import { castRay } from './buildWorld';
import { createCamera, viewOf, type View } from './orbit';
import type { Solid } from './solid';
import type { Brick } from '../model/types';

/** 브릭 몸의 모서리와 면 가운데. 이 중 하나라도 보이면 보이는 것이다 */
function samplesOf({ low, high }: Box): [number, number, number][] {
  const values = (axis: 0 | 1 | 2) => [low[axis] + 2, (low[axis] + high[axis]) / 2, high[axis] - 2];
  return values(0).flatMap((x) => values(1).flatMap((y) => values(2).map((z): [number, number, number] => [x, y, z])));
}

/**
 * 새 브릭이 앞 단계의 브릭에 모두 가려지지 않는 각도. 만든 사람이 보던 각도부터 90도씩 돌려 본다.
 * 다 가려지면 처음 각도에 isTurned 를 붙여 돌려 보라고 알린다.
 */
export function findClearAngle(
  shown: readonly Solid<Brick>[],
  fresh: readonly Solid<Brick>[],
  bounds: Box,
  start: Pick<View, 'yaw' | 'pitch'>,
): { yaw: number; pitch: number; isTurned: boolean } {
  const freshKeys = new Set(fresh.map(({ brick }) => brick.key));
  for (let quarter = 0; quarter < 4; quarter++) {
    const angle = { yaw: start.yaw + (quarter * Math.PI) / 2, pitch: start.pitch };
    const camera = createCamera(viewOf(bounds, 4 / 3, angle), 4 / 3);
    const [eyeX, eyeY, eyeZ] = camera.eye.map((value) => value * 200);
    const isSeen = fresh.every(({ bounds: own }) =>
      samplesOf(own).some(([x, y, z]) => {
        const ray: Ray = {
          from: [eyeX ?? 0, eyeY ?? 0, eyeZ ?? 0],
          toward: [x - (eyeX ?? 0), y - (eyeY ?? 0), z - (eyeZ ?? 0)],
        };
        const hit = castRay(shown, ray);
        return !hit || freshKeys.has(hit.key);
      }),
    );
    if (isSeen) return { ...angle, isTurned: quarter > 0 };
  }
  return { ...start, isTurned: false };
}
