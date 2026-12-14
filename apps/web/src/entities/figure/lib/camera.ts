import type { Piece } from './figureShape';
import { FLOATS_PER_VERTEX, rotation, type Vector } from './geometry';

const TARGET_Y = 2.84;
const EYE: Vector = [0, 4.1, 13.2];
const FIELD_OF_VIEW = 0.49;
/** 이 안에 들면 카메라를 움직이지 않는다 */
const COMFORT_RADIUS = 2.75;
const COMFORT_TOP = 5.85;

export interface Camera {
  eye: Vector;
  /** 열부터 적은 4×4 행렬 */
  matrix: number[];
  /** 화면 가운데가 0, 가장자리가 1 인 자리로 옮긴다 */
  project: (point: Vector) => [x: number, y: number];
}

/** 낚싯대나 큰 날개를 들어도 잘리지 않게 뒤로 물러난다. 돌려도 크기가 바뀌지 않게 둘레로 잰다 */
export function zoomFor(pieces: readonly Piece[]): number {
  let [radius, top] = [0, 0];
  for (const { shape, scale, turn, at, surface } of pieces) {
    if (surface === 'shadow') continue;
    const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = rotation(turn);
    for (let start = 0; start < shape.length; start += FLOATS_PER_VERTEX) {
      const x = (shape[start] ?? 0) * scale[0];
      const y = (shape[start + 1] ?? 0) * scale[1];
      const z = (shape[start + 2] ?? 0) * scale[2];
      radius = Math.max(radius, Math.hypot(a * x + d * y + g * z + at[0], c * x + f * y + i * z + at[2]));
      top = Math.max(top, b * x + e * y + h * z + at[1]);
    }
  }
  return Math.max(1, radius / COMFORT_RADIUS, (top - TARGET_Y) / (COMFORT_TOP - TARGET_Y));
}

export function createCamera(aspect: number, zoom: number): Camera {
  const eye: Vector = [0, TARGET_Y + (EYE[1] - TARGET_Y) * zoom, EYE[2] * zoom];
  const pitch = Math.atan2(eye[1] - TARGET_Y, eye[2]);
  const [cosine, sine] = [Math.cos(pitch), Math.sin(pitch)];
  const focal = 1 / Math.tan(FIELD_OF_VIEW / 2);
  const [near, far] = [1, 120];
  const depthScale = (far + near) / (near - far);
  const depthOffset = (2 * far * near) / (near - far);
  const moveY = -(eye[1] * cosine - eye[2] * sine);
  const moveZ = -(eye[1] * sine + eye[2] * cosine);

  const matrix = [
    focal / aspect,
    0,
    0,
    0,
    0,
    focal * cosine,
    depthScale * sine,
    -sine,
    0,
    -focal * sine,
    depthScale * cosine,
    -cosine,
    0,
    focal * moveY,
    depthScale * moveZ + depthOffset,
    -moveZ,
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
  };
}
