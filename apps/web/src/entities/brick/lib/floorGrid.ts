import { STEPS_PER_UNIT, type Box, type BrickShape } from './brickFile';
import type { Steps } from './turns';

/** 8mm 칸을 16×16 칸 보여 준다 */
const CELLS = 16;
const PITCH = 200;

function gridEdges(): Float32Array<ArrayBuffer> {
  const half = CELLS / 2;
  const values: number[] = [];
  for (let line = -half; line <= half; line++) {
    values.push(line, 0, -half, line, 0, half);
    values.push(-half, 0, line, half, 0, line);
  }
  return new Float32Array(values.map((value) => (value * PITCH) / STEPS_PER_UNIT));
}

const NO_BOX: Box = { low: [0, 0, 0], high: [0, 0, 0] };

/** 덩어리 장면의 바닥 격자. 면은 없고 선만 있다 */
export const FLOOR_GRID: BrickShape = {
  mesh: new Float32Array(0),
  edges: gridEdges(),
  studs: [],
  sockets: [],
  body: [],
  bounds: NO_BOX,
};

/** 첫 브릭이 없으면 원점에, 있으면 그 브릭 밑에 격자를 둔다. 칸 선은 스터드 사이를 지난다 */
export function floorGridAt(anchor: Box | null): Steps {
  if (!anchor) return [0, 0, 0];
  const snap = (axis: 0 | 2) => Math.round((anchor.low[axis] + anchor.high[axis]) / 2 / PITCH) * PITCH;
  return [snap(0), anchor.low[1], snap(2)];
}

/** 빈 덩어리 장면에서 첫 브릭이 놓이는 높이. 격자 위다 */
export const FLOOR_GRID_HEIGHT = 0;
