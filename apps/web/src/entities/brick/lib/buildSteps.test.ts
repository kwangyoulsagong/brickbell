import { describe, expect, it } from 'vitest';
import type { Brick } from '../model/types';
import { countParts, findGroups, MOST_IN_STEP, splitSteps } from './buildSteps';
import { createWorld, type BuildWorld } from './buildWorld';
import { solidAt } from './testParts';
import type { Steps } from './turns';

const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;

function worldWith() {
  const world = createWorld();
  const add = (part: string, at: Steps) => {
    const solid = solidAt(part, at);
    if (!world.add(solid)) throw new Error(`${part} 를 놓지 못했다`);
    return solid.brick.key;
  };
  const ground = add('3867', [0, FLOOR_TOP, 0]);
  return { world, add, ground };
}

/** 놓은 순서를 일부러 뒤섞는다 */
function buildHouse() {
  const { world, add, ground } = worldWith();
  for (let level = 1; level <= 3; level++) {
    add('3005', [100, FLOOR_TOP + BRICK_HEIGHT * level, 100]);
    add('3005', [-1500, FLOOR_TOP + BRICK_HEIGHT * level, 100]);
  }
  const roof = add('3001', [400, FLOOR_TOP + BRICK_HEIGHT * 4, 0]);
  const hanging = add('3024', [700, FLOOR_TOP + BRICK_HEIGHT * 3, 100]);
  for (let index = 0; index < 14; index++) add('3024', [-1300 + index * 200, FLOOR_TOP + 80, -1500]);
  return { world, ground, roof, hanging };
}

/** 바닥판 위에 떨어져 선 기둥 넷. 층마다 번갈아 놓는다 */
function buildPillars() {
  const { world, add, ground } = worldWith();
  const corners: Steps[] = [
    [-1500, 0, -1500],
    [1500, 0, -1500],
    [-1500, 0, 1500],
    [1500, 0, 1500],
  ];
  const pillars: number[][] = corners.map(() => []);
  for (let level = 1; level <= 4; level++) {
    for (const [index, [x, , z]] of corners.entries()) {
      pillars[index]?.push(add('3005', [x, FLOOR_TOP + BRICK_HEIGHT * level, z]));
    }
  }
  return { world, ground, pillars };
}

const allBut = (world: BuildWorld, ground: number) => new Set([...world.solids.keys()].filter((key) => key !== ground));

describe('splitSteps', () => {
  it('단계마다 새 브릭은 앞 단계나 같은 단계의 브릭에 붙어 있다', () => {
    const { world, ground } = buildHouse();
    const placed = new Set([ground]);

    for (const { bricks } of splitSteps(world, allBut(world, ground), new Set([ground]))) {
      bricks.forEach(({ key }) => placed.add(key));
      for (const { key } of bricks) expect(world.neighborsOf(key).some((other) => placed.has(other))).toBe(true);
    }
    expect(placed.size).toBe(world.solids.size);
  });

  it('처마에 매달린 것은 처마 다음에 나온다', () => {
    const { world, ground, roof, hanging } = buildHouse();
    const order = splitSteps(world, allBut(world, ground), new Set([ground])).flatMap(({ bricks }) =>
      bricks.map(({ key }) => key),
    );

    expect(order.indexOf(hanging)).toBeGreaterThan(order.indexOf(roof));
  });

  it('떨어진 기둥 넷은 하나씩 꼭대기까지 쌓인다', () => {
    const { world, ground, pillars } = buildPillars();
    const pillarOf = (brick: Brick) => pillars.findIndex((pillar) => pillar.includes(brick.key));

    const order = splitSteps(world, allBut(world, ground), new Set([ground])).map(({ bricks }) => {
      const owners = new Set(bricks.map(pillarOf));
      expect(owners.size).toBe(1);
      return [...owners][0];
    });

    expect(order).toEqual([...order].sort());
    expect(new Set(order).size).toBe(4);
  });

  it('한 단계는 8개를 넘지 않고, 나란히 깐 타일은 한 묶음이다', () => {
    const { world, ground } = buildHouse();
    const steps = splitSteps(world, allBut(world, ground), new Set([ground]));
    const tileSteps = steps.filter(({ bricks }) => bricks.every(({ part }) => part === '3024' && bricks.length > 1));

    for (const { bricks } of steps) expect(bricks.length).toBeLessThanOrEqual(MOST_IN_STEP);
    expect(tileSteps.map(({ bricks }) => bricks.length)).toEqual([8, 6]);
    expect(new Set(tileSteps.map(({ group }) => group)).size).toBe(1);
  });

  it('받침이 없는 덩어리 장면은 가장 낮은 브릭에서 시작한다', () => {
    const world = createWorld({ hasFloor: false });
    for (let level = 0; level < 3; level++) world.add(solidAt('3005', [0, BRICK_HEIGHT * level, 0]));

    const steps = splitSteps(world, new Set(world.solids.keys()), new Set());

    expect(steps.flatMap(({ bricks }) => bricks)).toHaveLength(3);
  });
});

describe('findGroups', () => {
  it('바닥판을 빼면 기둥마다 한 묶음이다', () => {
    const { world, ground } = buildPillars();

    expect(findGroups(world, allBut(world, ground))).toHaveLength(4);
  });
});

describe('countParts', () => {
  it('색이 다르면 따로 세고, 더하면 브릭 수와 같다', () => {
    const brick = (part: string, color: string): Brick => ({ key: 0, part, color, at: [0, 0, 0], turn: 0 });
    const counts = countParts([brick('3001', '4'), brick('3001', '1'), brick('3001', '4')]);

    expect(counts[0]).toEqual({ part: '3001', color: '4', count: 2 });
    expect(counts.reduce((sum, { count }) => sum + count, 0)).toBe(3);
  });
});
