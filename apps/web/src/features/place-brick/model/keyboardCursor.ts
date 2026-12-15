import { FACING_UP, type BuildWorld, type Steps } from '@/entities/brick';

const PITCH = 200;
/** 스터드는 8mm 칸의 한가운데에 있다 */
const STUD_OFFSET = 100;
const BRICK_HEIGHT = 240;

export type CursorStep = 'left' | 'right' | 'forward' | 'back' | 'up' | 'down';

const STEPS: Record<'left' | 'right' | 'forward' | 'back', readonly [number, number]> = {
  left: [-1, 0],
  right: [1, 0],
  forward: [0, -1],
  back: [0, 1],
};

/** 키보드로 고르는 자리. 화살표는 보고 있는 쪽을 기준으로 움직인다 */
export function createKeyboardCursor(worldOf: () => BuildWorld) {
  let column: [number, number] = [STUD_OFFSET, STUD_OFFSET];
  let level = Infinity;

  /** 그 칸에서 위를 보는 스터드의 높이들. 낮은 것부터 */
  const heightsAt = ([x, z]: readonly [number, number]) => {
    const near = worldOf().near({ low: [x - PITCH, -Infinity, z - PITCH], high: [x + PITCH, Infinity, z + PITCH] });
    const heights = near.flatMap(({ studs }) =>
      studs.filter(({ at, facing }) => facing === FACING_UP && at[0] === x && at[2] === z).map(({ at }) => at[1]),
    );
    return [...new Set(heights)].sort((a, b) => a - b);
  };

  const edges = () => {
    const solids = [...worldOf().solids.values()];
    const grounds = solids.filter(({ isGround }) => isGround);
    // 덩어리 장면에는 바닥판이 없다. 놓인 브릭 전체를 기준으로 센다
    const edgeOf = grounds.length > 0 ? grounds : solids;
    if (edgeOf.length === 0) return { left: 0, front: 0 };
    return {
      left: Math.min(...edgeOf.map(({ bounds }) => bounds.low[0])),
      front: Math.max(...edgeOf.map(({ bounds }) => bounds.high[2])),
    };
  };

  return {
    move(step: CursorStep, yaw: number): { point: Steps; facing: number } {
      if (step === 'up' || step === 'down') {
        level = step === 'up' ? level + 1 : Math.max(0, Math.min(level, heightsAt(column).length - 1) - 1);
      } else {
        // 보는 방향에 가장 가까운 축으로 돌린다
        const quarter = ((Math.round(yaw / (Math.PI / 2)) % 4) + 4) % 4;
        let [dx, dz] = STEPS[step];
        for (let turn = 0; turn < quarter; turn++) [dx, dz] = [dz, -dx];
        column = [column[0] + dx * PITCH, column[1] + dz * PITCH];
      }
      const heights = heightsAt(column);
      level = Math.min(level, Math.max(0, heights.length - 1));
      const height = heights[level] ?? 0;
      return { point: [column[0], height, column[1]], facing: FACING_UP };
    },
    describe(point: Steps, fits: boolean): string {
      const { left, front } = edges();
      const floor = Math.floor(point[1] / BRICK_HEIGHT) + 1;
      const fromLeft = Math.round((point[0] - left - STUD_OFFSET) / PITCH) + 1;
      const fromFront = Math.round((front - point[2] - STUD_OFFSET) / PITCH) + 1;
      return `${floor}층, 왼쪽에서 ${fromLeft}번째, 앞에서 ${fromFront}번째. ${fits ? '놓을 수 있어요' : '여기에는 들어가지 않아요'}`;
    },
  };
}
