import sharp from 'sharp';
import { turnPoint } from './grip.ts';
import type { Point, Triangle } from './ldraw.ts';

const SIZE = 160;
/** 두 배로 그려서 줄이면 가장자리가 매끈하다 */
const CANVAS = SIZE * 2;
const PADDING = 16;
/** 오른쪽 위에서 비스듬히 본다. 앞과 옆과 위가 함께 보인다 */
const VIEW: Point = [22, -32, 0];
/** 창이나 낚싯대처럼 길면 대각선으로 눕힌다 */
const LONG_RATIO = 2.6;
const DIAGONAL: Point = [0, 0, -45];
const LIGHT: Point = [-0.42, 0.7, 0.58];

function shade([a, b, c]: Triangle): number {
  const [ux, uy, uz] = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const [vx, vy, vz] = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const normal: Point = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx];
  const length = Math.hypot(...normal) || 1;
  const facing = normal[2] < 0 ? -1 : 1;
  const light = (facing * (normal[0] * LIGHT[0] + normal[1] * LIGHT[1] + normal[2] * LIGHT[2])) / length;
  return Math.round(96 + 136 * Math.max(0, light));
}

function bounds(points: Point[]) {
  const range = (axis: 0 | 1) => {
    let [low, high] = [Infinity, -Infinity];
    for (const point of points) {
      low = Math.min(low, point[axis]);
      high = Math.max(high, point[axis]);
    }
    return { middle: (low + high) / 2, length: high - low };
  };
  return { x: range(0), y: range(1) };
}

/** 색은 화면에서 입힌다. 여기서는 밝기만 남긴 그림을 만든다 */
export async function drawThumbnail(triangles: Triangle[]): Promise<Buffer> {
  const turnAll = (list: Triangle[], turn: Point) =>
    list.map(([a, b, c]): Triangle => [turnPoint(a, turn), turnPoint(b, turn), turnPoint(c, turn)]);
  let viewed = turnAll(triangles, VIEW);
  let box = bounds(viewed.flat());
  if (box.y.length > box.x.length * LONG_RATIO) {
    viewed = turnAll(viewed, DIAGONAL);
    box = bounds(viewed.flat());
  }

  const scale = (CANVAS - PADDING * 2) / Math.max(box.x.length, box.y.length);
  const depth = new Float32Array(CANVAS * CANVAS).fill(-Infinity);
  const pixels = Buffer.alloc(CANVAS * CANVAS * 2);
  const project = ([x, y, z]: Point): Point => [
    (x - box.x.middle) * scale + CANVAS / 2,
    (box.y.middle - y) * scale + CANVAS / 2,
    z,
  ];

  for (const triangle of viewed) {
    const tone = shade(triangle);
    const [a, b, c] = [project(triangle[0]), project(triangle[1]), project(triangle[2])];
    const area = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (area === 0) continue;
    const [left, right] = [Math.floor(Math.min(a[0], b[0], c[0])), Math.ceil(Math.max(a[0], b[0], c[0]))];
    const [top, bottom] = [Math.floor(Math.min(a[1], b[1], c[1])), Math.ceil(Math.max(a[1], b[1], c[1]))];
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const second = ((x - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (y - a[1])) / area;
        const third = ((b[0] - a[0]) * (y - a[1]) - (x - a[0]) * (b[1] - a[1])) / area;
        if (second < 0 || third < 0 || second + third > 1) continue;
        const z = a[2] + (b[2] - a[2]) * second + (c[2] - a[2]) * third;
        const pixel = y * CANVAS + x;
        if (z <= (depth[pixel] ?? 0)) continue;
        depth[pixel] = z;
        pixels[pixel * 2] = tone;
        pixels[pixel * 2 + 1] = 255;
      }
    }
  }

  return sharp(pixels, { raw: { width: CANVAS, height: CANVAS, channels: 2 } })
    .resize(SIZE)
    .webp({ quality: 70, alphaQuality: 80, effort: 6 })
    .toBuffer();
}
