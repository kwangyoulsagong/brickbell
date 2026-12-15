import { beforeEach, describe, expect, it } from 'vitest';
import { createWorld, type BuildWorld } from './buildWorld';
import { facesOf, type PartFace } from './faces';
import { findSpot, type Hand } from './findSpot';
import { solidOf } from './solid';
import { shapeOf, solidAt } from './testParts';
import { FACING_UP, TURNS, turnFacing, turnToward, spinAround, type Steps } from './turns';

const BASEPLATE = '3867';
const BRICK_2X4 = '3001';
const BRICK_1X2 = '3004';
const BRICK_1X1 = '3005';
const PLATE_1X1 = '3024';
const TILE_2X2 = '3068b';
const BRACKET = '99780';
const ARCH_1X6 = '3455';
const JUMPER = '3794b';
const GEM = '30153';
const ROUND_HOLLOW = '3062b';
/** 바닥판 두께가 4LDU 다. 원점은 윗면이라 4LDU 올려 놓는다 */
const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;

const hold = (part: string, face?: PartFace, spin = 0): Hand => {
  const shape = shapeOf(part);
  return {
    part,
    shape,
    isGround: part === BASEPLATE,
    color: '4',
    face: face ?? facesOf(shape)[0] ?? { facing: 3, by: 'socket' },
    spin,
  };
};
const up = (point: Steps) => ({ point, facing: FACING_UP });

describe('스물네 방향', () => {
  it('거울에 비춘 것 없이 스물넷이고 0번은 그대로다', () => {
    expect(TURNS).toHaveLength(24);
    expect([0, 1, 2, 3, 4, 5].map((facing) => turnFacing(0, facing))).toEqual([0, 1, 2, 3, 4, 5]);
  });

  it('네 번 돌리면 제자리로 온다', () => {
    for (let facing = 0; facing < 6; facing++) {
      const turns = [0, 1, 2, 3].reduce((turn) => spinAround(turn, facing), 5);
      expect(turns).toBe(5);
    }
  });

  it('고른 면이 원하는 쪽을 본다', () => {
    expect(new Set([0, 1, 2, 3].map((spin) => turnToward(3, 5, spin))).size).toBe(4);
    expect(turnFacing(turnToward(3, 5, 2), 3)).toBe(5);
  });
});

describe('놓을 수 있는 자리', () => {
  let world: BuildWorld;
  beforeEach(() => {
    world = createWorld();
    world.add(solidAt(BASEPLATE, [0, FLOOR_TOP, 0]));
  });
  const canPlace = (part: string, at: Steps, turn = 0) => world.canPlace(solidAt(part, at, turn));
  const put = (part: string, at: Steps, turn = 0) => {
    const solid = solidAt(part, at, turn);
    expect(world.add(solid)).toBe(true);
    return solid.brick.key;
  };

  it('바닥판의 스터드에 맞으면 들어간다', () => {
    expect(canPlace(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT, 0])).toBe(true);
  });

  it('허공과 어긋난 자리에는 들어가지 않는다', () => {
    expect(canPlace(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT + 80, 0])).toBe(false);
    expect(canPlace(BRICK_2X4, [60, FLOOR_TOP + BRICK_HEIGHT, 0])).toBe(false);
  });

  it('2×4 는 스터드 하나를 기둥 속에 넣어 반 칸 밀어 끼울 수 있다', () => {
    put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100]);

    expect(canPlace(BRICK_2X4, [100, FLOOR_TOP + BRICK_HEIGHT * 2, 100])).toBe(true);
  });

  it('스터드가 가득한 바닥판에서는 반 칸 밀면 벽이 걸린다', () => {
    expect(canPlace(BRICK_2X4, [100, FLOOR_TOP + BRICK_HEIGHT, 100])).toBe(false);
  });

  it('1×1 은 반 칸 밀면 벽이 스터드에 걸린다', () => {
    expect(canPlace(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100])).toBe(true);
    expect(canPlace(BRICK_1X1, [200, FLOOR_TOP + BRICK_HEIGHT, 100])).toBe(false);
  });

  it('몸이 겹치면 들어가지 않고, 옆에 닿는 것은 괜찮다', () => {
    put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100]);

    expect(canPlace(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100])).toBe(false);
    expect(canPlace(BRICK_1X1, [300, FLOOR_TOP + BRICK_HEIGHT, 100])).toBe(true);
  });

  it('타일 위에는 놓이지 않는다', () => {
    put(TILE_2X2, [0, FLOOR_TOP + 80, 0]);

    expect(canPlace(BRICK_1X1, [100, FLOOR_TOP + 80 + BRICK_HEIGHT, 100])).toBe(false);
  });

  it('아치 밑에는 납작한 것이 들어가고 기둥과는 겹치지 않는다', () => {
    put(ARCH_1X6, [0, FLOOR_TOP + BRICK_HEIGHT, 100]);

    expect(canPlace(PLATE_1X1, [100, FLOOR_TOP + 80, 100])).toBe(true);
    expect(canPlace(PLATE_1X1, [500, FLOOR_TOP + 80, 100])).toBe(false);
  });

  it('보석은 속이 뚫린 스터드에만 꽂힌다', () => {
    expect(canPlace(GEM, [100, FLOOR_TOP + 40, 100])).toBe(false);
    put(ROUND_HOLLOW, [100, FLOOR_TOP + BRICK_HEIGHT, 100]);

    expect(canPlace(GEM, [100, FLOOR_TOP + BRICK_HEIGHT + 40, 100])).toBe(true);
  });

  it('바닥판끼리는 겹치지 않고 이어 붙일 수 있다', () => {
    expect(canPlace(BASEPLATE, [1600, FLOOR_TOP, 0])).toBe(false);
    expect(canPlace(BASEPLATE, [3200, FLOOR_TOP, 0])).toBe(true);
    expect(canPlace(BASEPLATE, [3200, FLOOR_TOP + 80, 0])).toBe(false);
  });

  it('아래를 빼면 매달린 것을 모두 알려 준다', () => {
    const bottom = put(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT, 0]);
    const middle = put(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT * 2, 0]);
    const top = put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 3, 100]);

    expect(world.hangingOn(bottom).sort()).toEqual([middle, top].sort());
    expect(world.hangingOn(top)).toEqual([]);
  });

  it('브릭에 덮인 스터드만 감춘다', () => {
    const bottom = put(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT, 0]);
    put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 2, 100]);

    expect(world.coveredStuds(bottom, () => false).size).toBe(1);
    expect(world.coveredStuds(bottom, () => true).size).toBe(0);
  });

  describe('가리킨 곳에서 찾기', () => {
    it('가장 가까운 제 칸에 맞춘다', () => {
      const spot = findSpot(world, hold(BRICK_1X1), up([120, FLOOR_TOP, 85]));

      expect(spot).toMatchObject({ fits: true, draft: { at: [100, FLOOR_TOP + BRICK_HEIGHT, 100], turn: 0 } });
    });

    it('2×4 를 조금 비껴 가리켜도 반 칸 자리로 새지 않는다', () => {
      const spot = findSpot(world, hold(BRICK_2X4), up([40, FLOOR_TOP, 40]));

      expect(spot?.draft.at).toEqual([0, FLOOR_TOP + BRICK_HEIGHT, 0]);
    });

    it('타일만 있는 곳은 들어가지 않는다고 알려 준다', () => {
      put(TILE_2X2, [0, FLOOR_TOP + 80, 0]);

      expect(findSpot(world, hold(BRICK_1X1), up([0, FLOOR_TOP + 80, 0]))?.fits ?? false).toBe(false);
    });

    it('브래킷의 옆 스터드를 가리키면 타일이 옆을 보고 붙는다', () => {
      // 바닥판 바로 위에서는 타일 아래쪽이 바닥판의 스터드에 걸린다
      put(BRICK_1X2, [0, FLOOR_TOP + BRICK_HEIGHT, 100]);
      const bracket = solidAt(BRACKET, [0, FLOOR_TOP + BRICK_HEIGHT + 80, 100]);
      const side = bracket.studs.find(({ facing }) => facing !== FACING_UP);
      expect(world.add(bracket)).toBe(true);
      if (!side) throw new Error('옆 스터드가 없다');

      const spot = findSpot(world, hold('3069b'), { point: side.at, facing: side.facing });

      expect(spot?.fits).toBe(true);
      expect(turnFacing(spot?.draft.turn ?? 0, FACING_UP)).toBe(side.facing);
    });

    it('스터드 하나짜리 점퍼 위에서는 반 칸 밀린 자리에 놓인다', () => {
      put(JUMPER, [0, FLOOR_TOP + 80, 100]);

      const spot = findSpot(world, hold(BRICK_1X1), up([0, FLOOR_TOP + 80, 100]));

      expect(spot).toMatchObject({ fits: true, draft: { at: [0, FLOOR_TOP + 80 + BRICK_HEIGHT, 100] } });
    });

    it('스터드 쪽으로 들면 처마 밑에 매단다', () => {
      put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100]);
      put(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 2, 100]);
      put(BRICK_2X4, [400, FLOOR_TOP + BRICK_HEIGHT * 3, 0]);
      const plate = hold(PLATE_1X1, { facing: FACING_UP, by: 'stud' });

      const spot = findSpot(world, plate, { point: [700, FLOOR_TOP + BRICK_HEIGHT * 2, 100], facing: 3 });

      expect(spot).toMatchObject({ fits: true, draft: { at: [700, FLOOR_TOP + BRICK_HEIGHT * 2, 100], turn: 0 } });
      if (spot) expect(world.add(solidOf({ ...spot.draft, key: 9999 }, plate.shape, false))).toBe(true);
    });

    it('바닥판은 이웃한 판의 스터드와 줄이 맞는다', () => {
      const spot = findSpot(world, hold(BASEPLATE), up([3290, 0, 30]));

      expect(spot).toMatchObject({ fits: true, draft: { at: [3200, FLOOR_TOP, 0] } });
    });
  });
});
