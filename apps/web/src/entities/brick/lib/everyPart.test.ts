import { describe, expect, it } from 'vitest';
import catalog from '../model/parts.json';
import { createWorld } from './buildWorld';
import { touch } from './contact';
import { facesOf, type PartFace } from './faces';
import { findSpot } from './findSpot';
import { solidOf } from './solid';
import { brickAt, shapeOf, solidAt } from './testParts';
import { FACING_UP, oppositeFacing, TURNS, type Steps } from './turns';

const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;
/** 밑으로 길게 늘어지는 부품도 바닥에 닿지 않는 높이 */
const TALL_TOWER = 14;

/** 속이 뚫린 1×1 브릭을 쌓은 탑 위에 놓아 본다. 높이가 0 이면 바닥판 위다 */
function fitsOnTower(part: string, face: PartFace, height: number): boolean {
  const world = createWorld();
  world.add(solidAt('3867', [0, FLOOR_TOP, 0]));
  for (let level = 1; level <= height; level++) {
    world.add(solidAt('3062b', [100, FLOOR_TOP + BRICK_HEIGHT * level, 100]));
  }
  const hand = { part, shape: shapeOf(part), isGround: false, color: '4', face, spin: 0 };
  const top: Steps = [100, FLOOR_TOP + BRICK_HEIGHT * height, 100];
  return findSpot(world, hand, { point: top, facing: FACING_UP })?.fits ?? false;
}

/** 스터드에 1×1 브릭을 끼워 본다 */
function holdsBrick(part: string): boolean {
  const solid = solidOf(brickAt(part, [0, 0, 0]), shapeOf(part), false);
  return solid.studs.some((stud) =>
    TURNS.some((_, turn) => {
      const socket = solidAt('3005', [0, 0, 0], turn).sockets.find(({ kind }) => kind === 'grip');
      if (!socket || socket.facing !== oppositeFacing(stud.facing)) return false;
      const at: Steps = [stud.at[0] - socket.at[0], stud.at[1] - socket.at[1], stud.at[2] - socket.at[2]];
      return touch(solid, solidAt('3005', at, turn))?.isJoined ?? false;
    }),
  );
}

describe('부품 파일', () => {
  it('모든 부품을 어딘가에 끼울 수 있다', () => {
    const stuck = catalog.parts.flatMap(([id = '', name = '', kind = '']) => {
      const shape = shapeOf(id);
      if (kind === 'baseplate') return shape.body.length > 0 ? [] : [`${id} ${name}`];
      const canStand = facesOf(shape)
        .filter(({ by }) => by === 'socket')
        .some((face) => fitsOnTower(id, face, 0) || fitsOnTower(id, face, TALL_TOWER));
      return canStand || holdsBrick(id) ? [] : [`${id} ${name}`];
    });

    expect(stuck).toEqual([]);
  }, 60_000);

  it('모양에 빠진 점이 없고 한 개가 40,000면을 넘지 않는다', () => {
    for (const [id = ''] of catalog.parts) {
      const { mesh } = shapeOf(id);
      expect(mesh.every(Number.isFinite), id).toBe(true);
      expect(mesh.length / 18, id).toBeLessThanOrEqual(40_000);
    }
  }, 60_000);
});
