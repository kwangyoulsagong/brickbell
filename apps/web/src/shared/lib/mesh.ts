/** 점마다 위치 셋과 방향 셋. 점 세 개가 면 하나다 */
export type Shape = Float32Array<ArrayBuffer>;
export const FLOATS_PER_VERTEX = 6;

/** 이보다 크게 꺾이면 모서리다. 36도 */
const CREASE_COSINE = Math.cos(Math.PI / 5);

export async function unzip(body: ReadableStream<Uint8Array<ArrayBuffer>>): Promise<ArrayBuffer> {
  return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** 점과 면만 있는 파일에서 빛을 받을 방향을 계산한다. 완만하게 만나는 면끼리만 섞는다 */
export function shadeMesh(positions: Int16Array, indices: Uint16Array, stepsPerUnit: number): Shape {
  const [pointCount, indexCount] = [positions.length / 3, indices.length];
  const faceCount = indexCount / 3;
  const axis = (corner: number, offset: number) => (positions[(indices[corner] ?? 0) * 3 + offset] ?? 0) / stepsPerUnit;

  // 길이를 나누지 않은 외적이라 넓은 면이 더 크게 섞인다
  const crosses = new Float32Array(faceCount * 3);
  const lengths = new Float32Array(faceCount);
  const facesAtPoint: number[][] = Array.from({ length: pointCount }, () => []);
  for (let face = 0; face < faceCount; face++) {
    const first = face * 3;
    const [ux, uy, uz, vx, vy, vz] = [
      axis(first + 1, 0) - axis(first, 0),
      axis(first + 1, 1) - axis(first, 1),
      axis(first + 1, 2) - axis(first, 2),
      axis(first + 2, 0) - axis(first, 0),
      axis(first + 2, 1) - axis(first, 1),
      axis(first + 2, 2) - axis(first, 2),
    ];
    const cross = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx] as const;
    crosses.set(cross, first);
    lengths[face] = Math.hypot(...cross) || 1;
    for (let corner = first; corner < first + 3; corner++) facesAtPoint[indices[corner] ?? 0]?.push(face);
  }

  const shape = new Float32Array(indexCount * FLOATS_PER_VERTEX);
  for (let corner = 0; corner < indexCount; corner++) {
    const own = Math.floor(corner / 3);
    const normal = [0, 0, 0];
    for (const face of facesAtPoint[indices[corner] ?? 0] ?? []) {
      let cosine = 0;
      for (let offset = 0; offset < 3; offset++) {
        cosine += (crosses[own * 3 + offset] ?? 0) * (crosses[face * 3 + offset] ?? 0);
      }
      if (face !== own && cosine / ((lengths[own] ?? 1) * (lengths[face] ?? 1)) < CREASE_COSINE) continue;
      for (let offset = 0; offset < 3; offset++)
        normal[offset] = (normal[offset] ?? 0) + (crosses[face * 3 + offset] ?? 0);
    }
    const length = Math.hypot(...normal) || 1;
    const start = corner * FLOATS_PER_VERTEX;
    for (let offset = 0; offset < 3; offset++) {
      shape[start + offset] = axis(corner, offset);
      shape[start + 3 + offset] = (normal[offset] ?? 0) / length;
    }
  }
  return shape;
}
