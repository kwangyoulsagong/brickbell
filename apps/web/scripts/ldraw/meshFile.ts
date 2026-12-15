import { gzipSync } from 'node:zlib';
import type { Triangle } from './ldraw.ts';

/** 0.1LDU 까지 적는다. 1LDU 가 0.4mm 라 눈에 보이지 않는 차이다 */
const STEPS_PER_UNIT = 10;

export interface IndexedMesh {
  positions: number[];
  indices: number[];
}

export function indexMesh(triangles: Triangle[]): IndexedMesh {
  const known = new Map<string, number>();
  const mesh: IndexedMesh = { positions: [], indices: [] };

  for (const triangle of triangles) {
    const corners = triangle.map((point) => {
      const rounded = point.map((value) => Math.round(value * STEPS_PER_UNIT) + 0);
      const key = rounded.join();
      const existing = known.get(key);
      if (existing !== undefined) return existing;
      known.set(key, known.size);
      mesh.positions.push(...rounded);
      return known.size - 1;
    });
    // 반올림하고 나면 납작해지는 면이 있다
    if (new Set(corners).size === 3) mesh.indices.push(...corners);
  }
  return mesh;
}

/** 점 개수, 번호 개수, 점(int16), 번호(uint16) 순서다. 브라우저의 readPartMesh 와 짝이다 */
export function encodeMesh({ positions, indices }: IndexedMesh): Buffer {
  return gzipSync(
    Buffer.concat([
      Buffer.from(new Uint16Array([positions.length / 3, indices.length]).buffer),
      Buffer.from(new Int16Array(positions).buffer),
      Buffer.from(new Uint16Array(indices).buffer),
    ]),
    { level: 9 },
  );
}
