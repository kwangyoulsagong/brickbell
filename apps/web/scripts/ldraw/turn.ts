import type { Point } from './ldraw.ts';

const DEGREE = Math.PI / 180;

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
