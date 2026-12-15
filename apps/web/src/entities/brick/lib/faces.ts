import type { ConnectorShape } from './brickFile';
import { FACING_DOWN } from './turns';

/** 부품에서 끼울 수 있는 한쪽 면. 밑면의 받는 자리나 윗면의 스터드다 */
export interface PartFace {
  facing: number;
  by: 'socket' | 'stud';
}

/** 밑면이 맨 앞이고, 나머지는 자리가 많은 면부터 나온다 */
export function facesOf({ studs, sockets }: ConnectorShape): PartFace[] {
  const faces = [0, 1, 2, 3, 4, 5].flatMap((facing) => [
    {
      facing,
      by: 'socket' as const,
      count: sockets.filter((socket) => socket.facing === facing && socket.kind !== 'loose').length,
    },
    { facing, by: 'stud' as const, count: studs.filter((stud) => stud.facing === facing).length },
  ]);
  const rank = ({ facing, by, count }: (typeof faces)[number]) => {
    if (by === 'socket' && facing === FACING_DOWN) return Infinity;
    return count;
  };
  return faces
    .filter(({ count }) => count > 0)
    .sort((a, b) => rank(b) - rank(a))
    .map(({ facing, by }) => ({ facing, by }));
}
