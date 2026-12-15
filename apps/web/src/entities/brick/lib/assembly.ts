import type { BrickDraft } from '../model/types';
import { boundsOfBoxes, type Box, type ConnectorShape, type Socket, type Stud } from './brickFile';
import type { BuildWorld } from './buildWorld';
import { addSteps } from './solid';
import { composeTurns, oppositeFacing, turnSteps, type Steps } from './turns';

/** 덩어리 안의 부품 하나. 자리와 방향은 덩어리 장면의 것이다 */
export interface Piece extends BrickDraft {
  /** 덩어리 안에서 덮여 그리지 않는 스터드 */
  hiddenStuds: ReadonlySet<number>;
}

/**
 * 덩어리 한 벌의 모양. 안에서 서로 맞물린 자리는 빼고 남는 스터드와 받는 자리만 갖는다.
 * 덩어리가 바뀔 때 한 번만 만든다. 끼운 곳은 이것을 돌리고 옮기기만 한다
 */
export interface AssemblyShape extends ConnectorShape {
  pieces: readonly Piece[];
  /** studs 의 몇째가 어느 조각의 몇째 스터드인지 */
  studOwners: readonly { piece: number; stud: number }[];
}

export const isAssemblyShape = (shape: ConnectorShape): shape is AssemblyShape => 'pieces' in shape;

const spotKey = (facing: number, at: Steps) => `${facing}|${at.join()}`;

/** 끼운 자리에서 조각들이 장면의 어디에 오는지. covered 는 끼운 곳에서 덮인 덩어리의 스터드다 */
export function expandAssembly(
  { at, turn }: Pick<BrickDraft, 'at' | 'turn'>,
  shape: AssemblyShape,
  covered: ReadonlySet<number> = new Set(),
): Piece[] {
  const extra = new Map<number, number[]>();
  for (const index of covered) {
    const owner = shape.studOwners[index];
    if (owner) extra.set(owner.piece, [...(extra.get(owner.piece) ?? []), owner.stud]);
  }
  return shape.pieces.map((piece, index) => {
    const added = extra.get(index);
    return {
      ...piece,
      at: addSteps(turnSteps(turn, piece.at), at),
      turn: composeTurns(turn, piece.turn),
      hiddenStuds: added ? new Set([...piece.hiddenStuds, ...added]) : piece.hiddenStuds,
    };
  });
}

/** 덩어리 장면의 월드로 그 덩어리의 모양을 만든다. 비어 있으면 null */
export function makeAssemblyShape(world: BuildWorld, isClear: (color: string) => boolean): AssemblyShape | null {
  const solids = [...world.solids.values()].sort((a, b) => a.brick.key - b.brick.key);
  if (solids.length === 0) return null;
  const isSeeThrough = (key: number) => isClear(world.solids.get(key)?.brick.color ?? '');
  const pieces: Piece[] = [];
  const studs: Stud[] = [];
  const studOwners: { piece: number; stud: number }[] = [];
  const filled = new Set<string>();

  for (const solid of solids) {
    const { brick, shape } = solid;
    const allCovered = world.coveredStuds(brick.key, () => false);
    const drawnCovered = world.coveredStuds(brick.key, isSeeThrough);
    const first = pieces.length;
    if (isAssemblyShape(shape)) {
      pieces.push(...expandAssembly(brick, shape, drawnCovered));
    } else {
      pieces.push({ part: brick.part, color: brick.color, at: brick.at, turn: brick.turn, hiddenStuds: drawnCovered });
    }
    solid.studs.forEach((stud, index) => {
      if (allCovered.has(index)) {
        filled.add(spotKey(oppositeFacing(stud.facing), stud.at));
        return;
      }
      const owner = isAssemblyShape(shape) ? shape.studOwners[index] : { piece: 0, stud: index };
      if (!owner) return;
      studs.push(stud);
      studOwners.push({ piece: first + owner.piece, stud: owner.stud });
    });
  }

  const sockets: Socket[] = solids.flatMap(({ sockets: own }) =>
    own.filter(({ facing, at }) => !filled.has(spotKey(facing, at))),
  );
  const body: Box[] = solids.flatMap(({ body: own }) => own);
  return { pieces, studs, studOwners, sockets, body, bounds: boundsOfBoxes(body) };
}
