import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { describe, expect, it } from 'vitest';
import { EMPTY_DESIGN } from '../model/design';
import { FIGURE_PARTS } from '../model/parts';
import { SLOT_OF_KIND, type PartSlot } from '../model/types';
import { FLOATS_PER_VERTEX, type Shape } from './geometry';
import { minifigureShape } from './minifigureShape';
import { readPartMesh } from './partMesh';

const FOLDER = join(import.meta.dirname, '../../../../public/figure/parts');
const BODY_LIMIT = 12_000;
/** 자리마다 가장 무거운 것을 하나씩 다 달아도 이 안이다 */
const FIGURE_LIMIT = 60_000;

const triangleCount = (shape: Shape) => shape.length / FLOATS_PER_VERTEX / 3;
const load = (file: string) => {
  const raw = gunzipSync(readFileSync(join(FOLDER, file)));
  return readPartMesh(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
};
const encode = (points: number[], indices: number[]) =>
  new Uint8Array([
    ...new Uint8Array(new Uint16Array([points.length / 3, indices.length]).buffer),
    ...new Uint8Array(new Int16Array(points).buffer),
    ...new Uint8Array(new Uint16Array(indices).buffer),
  ]).buffer;
const normalAt = (shape: Shape, vertex: number) =>
  [...shape.slice(vertex * FLOATS_PER_VERTEX + 3, vertex * FLOATS_PER_VERTEX + 6)].map((value) =>
    Number(value.toFixed(2)),
  );

describe('readPartMesh', () => {
  it('직각으로 만나는 면은 모서리로 남긴다', () => {
    const shape = readPartMesh(encode([0, 0, 0, 200, 0, 0, 0, 200, 0, 0, 0, 200], [0, 1, 2, 0, 3, 1]));

    expect(normalAt(shape, 0)).toEqual([0, 0, 1]);
    expect(normalAt(shape, 3)).toEqual([0, 1, 0]);
  });

  it('완만하게 만나는 면은 방향을 섞는다', () => {
    const shape = readPartMesh(encode([0, 0, 0, 200, 0, 0, 0, 200, 0, 200, -200, 40], [0, 1, 2, 0, 3, 1]));

    expect(normalAt(shape, 0)).not.toEqual([0, 0, 1]);
  });

  it('부품 파일을 모두 읽을 수 있고, 자리마다 가장 무거운 것을 달아도 60,000면 안이다', () => {
    const heaviest = new Map<PartSlot, number>();
    for (const { id, kind } of FIGURE_PARTS) {
      const shape = load(`${id}.bin`);
      expect(shape.length, id).toBeGreaterThan(0);
      expect(shape.every(Number.isFinite), id).toBe(true);
      const slot = SLOT_OF_KIND[kind];
      heaviest.set(slot, Math.max(heaviest.get(slot) ?? 0, triangleCount(shape)));
    }
    const body = minifigureShape.body(EMPTY_DESIGN.picks).reduce((sum, { shape }) => sum + triangleCount(shape), 0);

    expect(body).toBeLessThanOrEqual(BODY_LIMIT);
    expect([...heaviest.values()].reduce((sum, count) => sum + count, body)).toBeLessThanOrEqual(FIGURE_LIMIT);
  });
});
