import { describe, expect, it } from 'vitest';
import { assemblyPart, firstSections } from '../model/build';
import type { Scene, SceneBrick } from '../model/types';
import { makeAssemblyShape } from './assembly';
import type { BrickShape } from './brickFile';
import { castRay, createWorld } from './buildWorld';
import { createSceneWorlds } from './sceneWorlds';
import { solidOf } from './solid';
import { brickAt, shapeOf, solidAt } from './testParts';
import { FACING_UP, type Steps } from './turns';

const BASEPLATE = '3867';
const BRICK_2X4 = '3001';
const BRICK_1X1 = '3005';
const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;
const isClear = () => false;

describe('바닥 없는 덩어리 장면', () => {
  it('첫 브릭은 허공 어디에나 놓이고, 다음 브릭은 맞물려야 한다', () => {
    const world = createWorld({ hasFloor: false });
    expect(world.canPlace(solidAt(BRICK_2X4, [0, -400, 0]))).toBe(true);
    world.add(solidAt(BRICK_2X4, [0, -400, 0]));

    expect(world.canPlace(solidAt(BRICK_2X4, [2000, 0, 0]))).toBe(false);
    expect(world.canPlace(solidAt(BRICK_2X4, [0, -400 - BRICK_HEIGHT, 0]))).toBe(true);
  });

  it('첫 브릭을 빼면 그다음에 놓은 브릭에서 이어진 것만 남는다', () => {
    const world = createWorld({ hasFloor: false });
    const first = solidAt(BRICK_2X4, [0, 0, 0]);
    const second = solidAt(BRICK_2X4, [0, BRICK_HEIGHT, 0]);
    const third = solidAt(BRICK_1X1, [100, BRICK_HEIGHT * 2, 100]);
    [first, second, third].forEach((solid) => world.add(solid));

    expect(world.hangingOn(first.brick.key)).toEqual([]);
    expect(world.hangingOn(second.brick.key)).toEqual([third.brick.key]);
  });
});

describe('덩어리 모양', () => {
  const tower = () => {
    const world = createWorld({ hasFloor: false });
    world.add(solidAt(BRICK_2X4, [0, 0, 0]));
    world.add(solidAt(BRICK_2X4, [0, BRICK_HEIGHT, 0]));
    const shape = makeAssemblyShape(world, isClear);
    if (!shape) throw new Error('모양이 없다');
    return shape;
  };

  it('안에서 맞물린 자리는 빼고 남는 스터드와 받는 자리만 남긴다', () => {
    const shape = tower();
    const up = shape.studs.filter(({ facing }) => facing === FACING_UP);

    expect(up).toHaveLength(8);
    expect(up.every(({ at }) => at[1] === BRICK_HEIGHT)).toBe(true);
    expect(shape.sockets.every(({ at }) => at[1] < BRICK_HEIGHT)).toBe(true);
    expect(shape.pieces).toHaveLength(2);
  });

  it('바닥판에 끼우고 그 위에 브릭을 놓을 수 있다', () => {
    const shape = tower();
    const world = createWorld();
    world.add(solidAt(BASEPLATE, [0, FLOOR_TOP, 0]));
    const instance = solidOf(brickAt(assemblyPart(1), [0, FLOOR_TOP + BRICK_HEIGHT, 0]), shape, false);

    expect(world.add(instance)).toBe(true);
    expect(world.canPlace(solidAt(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 3, 100]))).toBe(true);
    expect(world.canPlace(solidAt(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 2, 100]))).toBe(false);
  });
});

describe('지난 단계와 숨긴 섹션', () => {
  it('뒤 단계의 브릭에만 붙는 자리는 까닭을 알려 준다', () => {
    const world = createWorld();
    world.add(solidAt(BASEPLATE, [0, FLOOR_TOP, 0]));
    const later = solidAt(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT, 0]);
    world.add(later);
    world.setRules({ canHold: (key) => key !== later.brick.key, isHidden: () => false });

    expect(world.refuse(solidAt(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 2, 100]))).toBe('later');
    expect(world.refuse(solidAt(BRICK_1X1, [500, FLOOR_TOP + BRICK_HEIGHT, 100]))).toBeNull();
  });

  it('숨긴 브릭과 겹치면 숨긴 섹션 때문이라고 알려 준다', () => {
    const world = createWorld();
    world.add(solidAt(BASEPLATE, [0, FLOOR_TOP, 0]));
    const hidden = solidAt(BRICK_2X4, [0, FLOOR_TOP + BRICK_HEIGHT, 0]);
    world.add(hidden);
    world.setRules({ canHold: (key) => key !== hidden.brick.key, isHidden: (key) => key === hidden.brick.key });

    expect(world.refuse(solidAt(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT, 100]))).toBe('hidden');
  });
});

describe('겨냥', () => {
  it('지나가는 칸만 보아도 모두 보는 것과 같은 브릭을 맞힌다', () => {
    const world = createWorld();
    for (let x = 0; x < 6; x++) world.add(solidAt(BASEPLATE, [x * 3200, FLOOR_TOP, 0]));
    for (let x = 0; x < 40; x++) world.add(solidAt(BRICK_2X4, [x * 400 + 100, FLOOR_TOP + BRICK_HEIGHT, 1000]));
    const rays = Array.from({ length: 60 }, (_, index) => {
      const from: Steps = [index * 300 - 2000, 4000, -3000 + (index % 7) * 900];
      const toward: Steps = [Math.sin(index) * 800, -2000, 1500 + Math.cos(index) * 900];
      return { from, toward };
    });

    for (const ray of rays) expect(world.castRay(ray)?.key).toBe(castRay(world.solids.values(), ray)?.key);
  });
});

describe('장면 여럿', () => {
  const parts = new Map<string, BrickShape>([BASEPLATE, BRICK_2X4, BRICK_1X1].map((id) => [id, shapeOf(id)]));
  let key = 1000;
  const brick = (part: string, at: Steps): SceneBrick => ({ key: key++, part, color: '4', at, turn: 0, step: 0 });
  const scene = (id: number, bricks: SceneBrick[]): Scene => ({ id, name: `${id}`, bricks, sections: firstSections() });

  const lower = brick(BRICK_2X4, [0, 0, 0]);
  const upper = brick(BRICK_2X4, [0, BRICK_HEIGHT, 0]);
  const onTop = brick(BRICK_1X1, [100, FLOOR_TOP + BRICK_HEIGHT * 3, 100]);
  const before = [
    scene(0, [brick(BASEPLATE, [0, FLOOR_TOP, 0]), brick(assemblyPart(1), [0, FLOOR_TOP + BRICK_HEIGHT, 0]), onTop]),
    scene(1, [lower, upper]),
  ];

  it('덩어리에서 빼면 끼운 곳에 매달린 브릭을 알려 주고, 해 본 것은 되돌린다', () => {
    const worlds = createSceneWorlds(parts, isClear);
    expect(worlds.sync(before).rejected.size).toBe(0);
    const after = [before[0], scene(1, [lower])].flatMap((known) => known ?? []);

    const trial = worlds.trial(after, before, 1);

    expect(trial.hanging.get(0)).toEqual([onTop.key]);
    expect(worlds.world(1).solids.size).toBe(2);
  });

  it('덩어리를 고쳐 끼운 곳에서 겹치면 알려 준다', () => {
    const worlds = createSceneWorlds(parts, isClear);
    worlds.sync(before);
    const after = [before[0], scene(1, [lower, upper, brick(BRICK_1X1, [100, BRICK_HEIGHT * 2, 100])])].flatMap(
      (known) => known ?? [],
    );

    expect(worlds.trial(after, before, 1).overlapping.get(0)).toHaveLength(1);
  });

  it('설명서에는 끼운 덩어리를 부품으로 펼쳐 넣는다', () => {
    const worlds = createSceneWorlds(parts, isClear);
    worlds.sync(before);

    const parts2 = [...worlds.flatten().solids.values()].map(({ brick: placed }) => placed.part).sort();

    expect(parts2).toEqual([BRICK_2X4, BRICK_2X4, BRICK_1X1, BASEPLATE].sort());
  });
});
