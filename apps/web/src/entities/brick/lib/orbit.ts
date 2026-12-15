import type { Ray } from './buildWorld';
import { STEPS_PER_UNIT, type Box } from './brickFile';

/** 1 은 8mm 다. 위가 +y */
type Vector = readonly [x: number, y: number, z: number];

export interface View {
  yaw: number;
  pitch: number;
  distance: number;
  target: Vector;
}

export interface Camera {
  eye: Vector;
  /** 열부터 적은 4×4 행렬 */
  matrix: number[];
  /** 화면 가운데가 0, 가장자리가 1 인 자리로 옮긴다 */
  project: (point: Vector) => [x: number, y: number];
  /** 화면의 한 점에서 장면으로 쏘는 빛줄기. 브릭의 좌표로 준다 */
  rayAt: (x: number, y: number) => Ray;
}

const DEGREE = Math.PI / 180;
/** 바닥 밑으로는 내려가지 않는다 */
const LOWEST = 5 * DEGREE;
const HIGHEST = 85 * DEGREE;
const NEAREST = 4;
const FURTHEST = 400;
const FIELD_OF_VIEW = 0.6;

export const START_YAW = 32 * DEGREE;
export const START_PITCH = 32 * DEGREE;

const clamp = (value: number, low: number, high: number) => Math.max(low, Math.min(high, value));

export const limitView = (view: View): View => ({
  ...view,
  pitch: clamp(view.pitch, LOWEST, HIGHEST),
  distance: clamp(view.distance, NEAREST, FURTHEST),
});

/** 모두 들어오는 거리. 돌려도 잘리지 않게 대각선으로 잰다 */
export function viewOf({ low, high }: Box, aspect: number, angle: Pick<View, 'yaw' | 'pitch'>): View {
  const middle = (axis: 0 | 1 | 2) => (low[axis] + high[axis]) / 2 / STEPS_PER_UNIT;
  const radius = Math.hypot(high[0] - low[0], high[1] - low[1], high[2] - low[2]) / 2 / STEPS_PER_UNIT;
  const narrowest = Math.min(1, aspect);
  return limitView({
    ...angle,
    distance: radius / Math.sin(FIELD_OF_VIEW / 2) / narrowest,
    target: [middle(0), middle(1), middle(2)],
  });
}

/** 카메라의 오른쪽, 위, 뒤를 가리키는 방향 */
function axesOf({ yaw, pitch }: View): readonly [Vector, Vector, Vector] {
  const [sinYaw, cosYaw, sinPitch, cosPitch] = [Math.sin(yaw), Math.cos(yaw), Math.sin(pitch), Math.cos(pitch)];
  return [
    [cosYaw, 0, -sinYaw],
    [-sinYaw * sinPitch, cosPitch, -cosYaw * sinPitch],
    [sinYaw * cosPitch, sinPitch, cosYaw * cosPitch],
  ];
}

const dot = (a: Vector, b: Vector) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

export function createCamera(view: View, aspect: number): Camera {
  const [right, up, back] = axesOf(view);
  const { target, distance } = view;
  const eye: Vector = [target[0] + back[0] * distance, target[1] + back[1] * distance, target[2] + back[2] * distance];
  const focal = 1 / Math.tan(FIELD_OF_VIEW / 2);
  const [near, far] = [distance * 0.02, distance + 600];
  const depthScale = (far + near) / (near - far);
  const depthOffset = (2 * far * near) / (near - far);
  const column = (axis: 0 | 1 | 2) => [
    (right[axis] * focal) / aspect,
    up[axis] * focal,
    back[axis] * depthScale,
    -back[axis],
  ];
  const matrix = [
    ...column(0),
    ...column(1),
    ...column(2),
    (-dot(right, eye) * focal) / aspect,
    -dot(up, eye) * focal,
    -dot(back, eye) * depthScale + depthOffset,
    dot(back, eye),
  ];

  return {
    eye,
    matrix,
    project: ([x, y, z]) => {
      const row = (index: number) =>
        (matrix[index] ?? 0) * x +
        (matrix[4 + index] ?? 0) * y +
        (matrix[8 + index] ?? 0) * z +
        (matrix[12 + index] ?? 0);
      return [row(0) / row(3), row(1) / row(3)];
    },
    rayAt: (x, y) => {
      const [aside, above] = [(x * aspect) / focal, y / focal];
      const toward = (axis: 0 | 1 | 2) => right[axis] * aside + up[axis] * above - back[axis];
      return {
        from: [eye[0] * STEPS_PER_UNIT, eye[1] * STEPS_PER_UNIT, eye[2] * STEPS_PER_UNIT],
        toward: [toward(0), toward(1), toward(2)],
      };
    },
  };
}

/** 화면에서 움직인 만큼 장면을 옮긴다. x 와 y 는 장면 높이를 1 로 잰 값이다 */
export function panView(view: View, x: number, y: number): View {
  const [right, up] = axesOf(view);
  const scale = 2 * view.distance * Math.tan(FIELD_OF_VIEW / 2);
  const moved = (axis: 0 | 1 | 2) => view.target[axis] + (up[axis] * y - right[axis] * x) * scale;
  return { ...view, target: [moved(0), moved(1), moved(2)] };
}
