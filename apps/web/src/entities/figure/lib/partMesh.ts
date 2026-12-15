import { shadeMesh, unzip, type Shape } from '@/shared/lib';

const HEADER_VALUES = 2;
/** 파일은 0.1LDU 단위다. 20LDU 가 8mm, 곧 1 이다 */
const STEPS_PER_UNIT = 200;

/** 점 개수, 번호 개수, 점(int16), 번호(uint16) 순서다. scripts/ldraw/meshFile 과 짝이다 */
export function readPartMesh(file: ArrayBuffer): Shape {
  const [pointCount = 0, indexCount = 0] = new Uint16Array(file, 0, HEADER_VALUES);
  const positionsStart = HEADER_VALUES * 2;
  const positions = new Int16Array(file, positionsStart, pointCount * 3);
  const indices = new Uint16Array(file, positionsStart + positions.byteLength, indexCount);
  return shadeMesh(positions, indices, STEPS_PER_UNIT);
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
