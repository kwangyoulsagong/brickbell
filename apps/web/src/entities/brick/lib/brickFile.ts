import { shadeMesh, type Shape } from '@/shared/lib';
import type { Steps } from './turns';

/** 그릴 때는 8mm 를 1 로 센다 */
export const STEPS_PER_UNIT = 200;
const HEADER_BYTES = 4;
const STUD_FLAG = { hollow: 1, shared: 2 } as const;
const SOCKET_KINDS = ['grip', 'loose', 'pin'] as const;
const VALUES_PER_CONNECTOR = 5;
const PITCH = 200;

/** grip 은 물고, loose 는 들어가기만 하고, pin 은 속이 뚫린 스터드에만 꽂힌다 */
export type SocketKind = (typeof SOCKET_KINDS)[number];

export interface Stud {
  at: Steps;
  facing: number;
  isHollow: boolean;
  /** 부품 모양에 없는 스터드다. 따로 그린다 */
  isShared: boolean;
}

export interface Socket {
  at: Steps;
  facing: number;
  kind: SocketKind;
  /** 칸 한가운데가 아니라 반 칸 밀린 자리 */
  isBetween: boolean;
}

export interface Box {
  low: Steps;
  high: Steps;
}

/** 맞물리는 데 필요한 것만. 부품 하나일 수도, 덩어리 한 벌일 수도 있다 */
export interface ConnectorShape {
  studs: readonly Stud[];
  sockets: readonly Socket[];
  /** 다른 브릭이 들어올 수 없는 곳 */
  body: readonly Box[];
  bounds: Box;
}

export interface BrickShape extends ConnectorShape {
  mesh: Shape;
  /** 모서리 선의 두 끝 */
  edges: Float32Array<ArrayBuffer>;
}

/** 그릴 수 있는 부품 하나의 모양인지. 덩어리 한 벌은 그릴 모양이 없다 */
export const isPartShape = (shape: ConnectorShape): shape is BrickShape => 'mesh' in shape;

interface Header {
  points: number;
  corners: number;
  edgeEnds: number;
  studs: number[];
  sockets: number[];
  body: number[];
}

function rowsOf(values: readonly number[], width: number): number[][] {
  return Array.from({ length: values.length / width }, (_, row) => values.slice(row * width, (row + 1) * width));
}

const phaseOf = ({ at, facing }: { at: Steps; facing: number }) =>
  [facing, ...at.map((value) => ((value % PITCH) + PITCH) % PITCH)].join();

/** 같은 쪽을 보는 자리 중 가장 많은 무리가 제 칸이고, 나머지는 그 사이에 낀 자리다 */
function markBetween(sockets: readonly Omit<Socket, 'isBetween'>[]): Socket[] {
  const counts = new Map<string, number>();
  const gripping = sockets.filter(({ kind }) => kind !== 'loose');
  for (const socket of gripping) counts.set(phaseOf(socket), (counts.get(phaseOf(socket)) ?? 0) + 1);
  const most = (facing: number) =>
    gripping
      .filter((socket) => socket.facing === facing)
      .reduce((best, socket) => Math.max(best, counts.get(phaseOf(socket)) ?? 0), 0);
  const mostByFacing = [0, 1, 2, 3, 4, 5].map(most);
  return sockets.map((socket) => ({
    ...socket,
    isBetween: (counts.get(phaseOf(socket)) ?? 0) < (mostByFacing[socket.facing] ?? 0),
  }));
}

export function boundsOfBoxes(boxes: readonly Box[]): Box {
  const edge = (side: 'low' | 'high', axis: 0 | 1 | 2) =>
    boxes.reduce(
      (known, box) => (side === 'low' ? Math.min(known, box.low[axis]) : Math.max(known, box.high[axis])),
      side === 'low' ? Infinity : -Infinity,
    );
  return {
    low: [edge('low', 0), edge('low', 1), edge('low', 2)],
    high: [edge('high', 0), edge('high', 1), edge('high', 2)],
  };
}

/** scripts/brick-parts/brickFile 이 적은 파일을 읽는다 */
export function readBrickFile(file: ArrayBuffer): BrickShape {
  const [headerLength = 0] = new Uint32Array(file, 0, 1);
  const headerText = new TextDecoder().decode(new Uint8Array(file, HEADER_BYTES, headerLength));
  const header = JSON.parse(headerText) as Header;
  const positions = new Int16Array(file, HEADER_BYTES + headerLength, header.points * 3);
  const faces = new Uint16Array(file, positions.byteOffset + positions.byteLength, header.corners);
  const lines = new Uint16Array(file, faces.byteOffset + faces.byteLength, header.edgeEnds);

  const edges = new Float32Array(lines.length * 3);
  lines.forEach((point, end) => {
    for (let axis = 0; axis < 3; axis++) edges[end * 3 + axis] = (positions[point * 3 + axis] ?? 0) / STEPS_PER_UNIT;
  });
  const body = rowsOf(header.body, 6).map(([x1 = 0, y1 = 0, z1 = 0, x2 = 0, y2 = 0, z2 = 0]): Box => ({
    low: [x1, y1, z1],
    high: [x2, y2, z2],
  }));

  return {
    mesh: shadeMesh(positions, faces, STEPS_PER_UNIT),
    edges,
    studs: rowsOf(header.studs, VALUES_PER_CONNECTOR).map(([x = 0, y = 0, z = 0, facing = 0, flags = 0]) => ({
      at: [x, y, z],
      facing,
      isHollow: (flags & STUD_FLAG.hollow) !== 0,
      isShared: (flags & STUD_FLAG.shared) !== 0,
    })),
    sockets: markBetween(
      rowsOf(header.sockets, VALUES_PER_CONNECTOR).map(([x = 0, y = 0, z = 0, facing = 0, kind = 0]) => ({
        at: [x, y, z],
        facing,
        kind: SOCKET_KINDS[kind] ?? 'grip',
      })),
    ),
    body,
    bounds: boundsOfBoxes(body),
  };
}
