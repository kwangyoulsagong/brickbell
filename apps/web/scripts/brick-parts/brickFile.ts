import { gzipSync } from 'node:zlib';
import type { Line, Point, Stud, Triangle } from '../ldraw/ldraw.ts';
import { FACINGS } from './facing.ts';
import type { Socket } from './sockets.ts';
import type { Box } from './volume.ts';

/** 0.1LDU 까지 적는다. 브릭끼리 맞물리는 자리를 정수로 비교한다 */
const STEPS_PER_UNIT = 10;
const ALIGNED = 0.999;
const BYTES_PER_WORD = 4;

/** 브라우저의 entities/brick/lib/brickFile 과 짝이다. 숫자의 뜻도 그쪽과 같다 */
const STUD_FLAG = { hollow: 1, shared: 2 } as const;
const SOCKET_KIND = { grip: 0, loose: 1, pin: 2 } as const;

export interface PinSocket {
  at: Point;
  facing: number;
}

export interface BrickShape {
  /** 흔한 스터드를 뺀 모양 */
  triangles: readonly Triangle[];
  edges: readonly Line[];
  studs: readonly Stud[];
  sockets: readonly Socket[];
  pins: readonly PinSocket[];
  body: readonly Box[];
}

const toSteps = (point: Point) => point.map((value) => Math.round(value * STEPS_PER_UNIT) + 0);

/** 기울어진 스터드는 여섯 방향 중 하나가 아니다. 모양만 남고 끼우지는 못한다 */
const facingOf = (direction: Point) =>
  FACINGS.findIndex((facing) => facing.reduce((sum, value, axis) => sum + value * (direction[axis] ?? 0), 0) > ALIGNED);

export const isAligned = (stud: Stud) => facingOf(stud.direction) >= 0;

function uniqueRows(rows: number[][]): number[] {
  return [...new Map(rows.map((row) => [row.slice(0, 4).join(), row])).values()].flat();
}

/** 머리말 길이, 머리말(JSON), 점(int16), 면 번호(uint16), 선 번호(uint16) 순서다 */
export function encodeBrick({ triangles, edges, studs, sockets, pins, body }: BrickShape): Buffer {
  const known = new Map<string, number>();
  const positions: number[] = [];
  const indexOf = (point: Point) => {
    const steps = toSteps(point);
    const key = steps.join();
    const index = known.get(key) ?? known.size;
    if (index === known.size) {
      known.set(key, index);
      positions.push(...steps);
    }
    return index;
  };
  // 반올림하고 나면 납작해지는 면과 길이가 없는 선이 있다
  const faces = triangles.map((triangle) => triangle.map(indexOf)).filter((corners) => new Set(corners).size === 3);
  const lines = new Map(
    edges
      .map((edge) => edge.map(indexOf).sort((a, b) => a - b))
      .filter(([from, to]) => from !== to)
      .map((line) => [line.join(), line]),
  );
  if (known.size > 0xffff) throw new Error('점이 65,535개보다 많아요');

  const header = JSON.stringify({
    points: known.size,
    corners: faces.length * 3,
    edgeEnds: lines.size * 2,
    studs: uniqueRows(
      studs
        .filter(isAligned)
        .map(({ at, direction, isHollow, isShared }) => [
          ...toSteps(at),
          facingOf(direction),
          (isHollow ? STUD_FLAG.hollow : 0) | (isShared ? STUD_FLAG.shared : 0),
        ]),
    ),
    sockets: uniqueRows([
      ...sockets.map(({ at, facing, grips }) => [...toSteps(at), facing, grips ? SOCKET_KIND.grip : SOCKET_KIND.loose]),
      ...pins.map(({ at, facing }) => [...toSteps(at), facing, SOCKET_KIND.pin]),
    ]),
    body: body.flatMap(({ low, high }) => [...toSteps(low), ...toSteps(high)]),
  });
  // 뒤에 오는 숫자가 짝수 자리에서 시작해야 브라우저가 그대로 읽는다
  const padded = header.padEnd(Math.ceil(Buffer.byteLength(header) / BYTES_PER_WORD) * BYTES_PER_WORD);

  return gzipSync(
    Buffer.concat([
      Buffer.from(new Uint32Array([padded.length]).buffer),
      Buffer.from(padded),
      Buffer.from(new Int16Array(positions).buffer),
      Buffer.from(new Uint16Array(faces.flat()).buffer),
      Buffer.from(new Uint16Array([...lines.values()].flat()).buffer),
    ]),
    { level: 9 },
  );
}
