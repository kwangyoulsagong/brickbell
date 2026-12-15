import type { Box, Socket, Stud } from './brickFile';
import type { Solid } from './solid';
import { FACING_VECTORS, oppositeFacing, type Steps } from './turns';

/** 0.2mm 까지 어긋나도 맞물린 것으로 본다 */
const SNUG = 5;
/** 몸을 1.6mm 칸으로 나눴다. 비스듬한 면에서 반 칸까지는 겹친 것이 아니라 닿은 것이다 */
const TOUCH = 19;
const STUD_HALF_WIDTH = 40;
const STUD_HEIGHT = 40;

const AXES = [0, 1, 2] as const;

export const doBoxesMeet = (a: Box, b: Box, slack = 0) =>
  AXES.every((axis) => a.low[axis] < b.high[axis] - slack && b.low[axis] < a.high[axis] - slack);

const isSameSpot = (a: Steps, b: Steps) => AXES.every((axis) => Math.abs(a[axis] - b[axis]) <= SNUG);

/** 스터드가 들어가는 자리. 핀은 속이 뚫린 스터드라야 꽂힌다 */
function socketFor(stud: Stud, sockets: readonly Socket[]): Socket | undefined {
  const facing = oppositeFacing(stud.facing);
  return sockets.find(
    (socket) => socket.facing === facing && isSameSpot(socket.at, stud.at) && (socket.kind !== 'pin' || stud.isHollow),
  );
}

/** 스터드가 튀어나온 곳 */
export function studBox({ at, facing }: Stud, halfWidth = STUD_HALF_WIDTH): Box {
  const out = FACING_VECTORS[facing] ?? [0, 0, 0];
  const edge = (axis: 0 | 1 | 2, side: -1 | 1) =>
    out[axis] === 0 ? at[axis] + side * halfWidth : at[axis] + (out[axis] === side ? side * STUD_HEIGHT : 0);
  return { low: [edge(0, -1), edge(1, -1), edge(2, -1)], high: [edge(0, 1), edge(1, 1), edge(2, 1)] };
}

export interface Contact {
  /** 맞물려서 가려진 스터드의 순서 */
  coveredA: number[];
  coveredB: number[];
  /** 하나라도 꽉 물고 있으면 붙은 것이다 */
  isJoined: boolean;
}

interface Pressed {
  covered: number[];
  isJoined: boolean;
}

/** owner 의 스터드가 other 에 들어가는지. 막힌 면을 뚫으면 null */
function pressStuds(owner: Solid, other: Solid): Pressed | null {
  const pressed: Pressed = { covered: [], isJoined: false };
  for (const [index, stud] of owner.studs.entries()) {
    const box = studBox(stud);
    // 핀으로 꽂는 부품은 몸이 스터드 끝에 닿기만 한다. 닿는 것까지 본다
    if (!doBoxesMeet(box, other.bounds, -SNUG * 2)) continue;
    const socket = socketFor(stud, other.sockets);
    if (socket) {
      pressed.covered.push(index);
      if (socket.kind !== 'loose') pressed.isJoined = true;
    } else if (other.body.some((part) => doBoxesMeet(box, part, SNUG))) {
      return null;
    }
  }
  return pressed;
}

/** 두 브릭이 만나는 모습. 같이 있을 수 없으면 null */
export function touch(a: Solid, b: Solid): Contact | null {
  const areClose = doBoxesMeet(a.bounds, b.bounds, TOUCH);
  if (
    areClose &&
    a.body.some((box) => doBoxesMeet(box, b.bounds, TOUCH) && b.body.some((other) => doBoxesMeet(box, other, TOUCH)))
  ) {
    return null;
  }
  const fromA = pressStuds(a, b);
  const fromB = fromA && pressStuds(b, a);
  if (!fromA || !fromB) return null;
  return { coveredA: fromA.covered, coveredB: fromB.covered, isJoined: fromA.isJoined || fromB.isJoined };
}
