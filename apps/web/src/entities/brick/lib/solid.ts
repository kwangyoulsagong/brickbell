import type { BrickDraft } from '../model/types';
import type { Box, ConnectorShape, Socket, Stud } from './brickFile';
import { turnFacing, turnSteps, type Steps } from './turns';

/** 자리와 방향까지 정해진 브릭. 모든 자리가 장면의 좌표다 */
export interface Solid<Placed extends BrickDraft = BrickDraft> {
  brick: Placed;
  shape: ConnectorShape;
  isGround: boolean;
  bounds: Box;
  body: readonly Box[];
  studs: readonly Stud[];
  sockets: readonly Socket[];
}

export const addSteps = (a: Steps, b: Steps): Steps => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const subtractSteps = (a: Steps, b: Steps): Steps => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];

export function turnBox({ low, high }: Box, turn: number): Box {
  const [a, b] = [turnSteps(turn, low), turnSteps(turn, high)];
  return {
    low: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.min(a[2], b[2])],
    high: [Math.max(a[0], b[0]), Math.max(a[1], b[1]), Math.max(a[2], b[2])],
  };
}

export function solidOf<Placed extends BrickDraft>(
  brick: Placed,
  shape: ConnectorShape,
  isGround: boolean,
): Solid<Placed> {
  const { at, turn } = brick;
  const place = (steps: Steps) => addSteps(turnSteps(turn, steps), at);
  const placeBox = (box: Box): Box => {
    const { low, high } = turnBox(box, turn);
    return { low: addSteps(low, at), high: addSteps(high, at) };
  };
  return {
    brick,
    shape,
    isGround,
    bounds: placeBox(shape.bounds),
    body: shape.body.map(placeBox),
    studs: shape.studs.map((stud) => ({ ...stud, at: place(stud.at), facing: turnFacing(turn, stud.facing) })),
    sockets: shape.sockets.map((socket) => ({
      ...socket,
      at: place(socket.at),
      facing: turnFacing(turn, socket.facing),
    })),
  };
}
