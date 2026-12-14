import { FLOATS_PER_VERTEX, type Shape } from './geometry';

const HEADER_VALUES = 2;
/** 파일은 0.1LDU 단위다. 20LDU 가 8mm, 곧 1 이다 */
const STEPS_PER_UNIT = 200;
/** 이보다 크게 꺾이면 모서리다. 36도 */
const CREASE_COSINE = Math.cos(Math.PI / 5);

async function unzip(body: ReadableStream<Uint8Array<ArrayBuffer>>): Promise<ArrayBuffer> {
  return new Response(body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}

/** 점과 면만 있는 파일에서 빛을 받을 방향을 계산한다. 완만하게 만나는 면끼리만 섞는다 */
export function readPartMesh(file: ArrayBuffer): Shape {
  const [pointCount = 0, indexCount = 0] = new Uint16Array(file, 0, HEADER_VALUES);
  const positionsStart = HEADER_VALUES * 2;
  const positions = new Int16Array(file, positionsStart, pointCount * 3);
  const indices = new Uint16Array(file, positionsStart + positions.byteLength, indexCount);
  const faceCount = indexCount / 3;
  const axis = (corner: number, offset: number) =>
    (positions[(indices[corner] ?? 0) * 3 + offset] ?? 0) / STEPS_PER_UNIT;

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

/** 이만큼만 들고 있는다. 부품을 많이 입어 봐도 메모리가 계속 늘지 않는다 */
const REMEMBERED_PARTS = 40;
const loading = new Map<string, Promise<Shape>>();

/** 최근에 받은 부품은 다시 풀지 않는다. 실패한 것은 잊어서 다시 누르면 다시 받는다 */
export function loadPartMesh(url: string): Promise<Shape> {
  const known = loading.get(url);
  if (known) {
    // 방금 쓴 것을 맨 뒤로 보낸다. 앞에 있는 것부터 잊는다
    loading.delete(url);
    loading.set(url, known);
    return known;
  }
  // 목록의 작은 그림 백여 장보다 방금 고른 부품이 먼저다
  const request = fetch(url, { priority: 'high' }).then(async (response) => {
    if (!response.ok || !response.body) throw new Error(`부품 파일을 받지 못했다: ${response.status} ${url}`);
    return readPartMesh(await unzip(response.body));
  });
  loading.set(url, request);
  for (const oldest of loading.keys()) {
    if (loading.size <= REMEMBERED_PARTS) break;
    loading.delete(oldest);
  }
  request.catch(() => loading.delete(url));
  return request;
}
