import { describe, expect, it } from 'vitest';
import type { Brick } from '../model/types';
import { countParts, listSteps } from './buildSteps';
import { createWorld } from './buildWorld';
import { solidAt } from './testParts';
import type { Steps } from './turns';

const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;

/** 놓은 순서를 일부러 뒤섞는다 */
function buildHouse() {
  const world = createWorld();
  const add = (part: string, at: Steps) => {
    const solid = solidAt(part, at);
    if (!world.add(solid)) throw new Error(`${part} 를 놓지 못했다`);
    return solid.brick.key;
  };
  add('3867', [0, FLOOR_TOP, 0]);
  for (let level = 1; level <= 3; level++) {
    add('3005', [100, FLOOR_TOP + BRICK_HEIGHT * level, 100]);
    add('3005', [-1500, FLOOR_TOP + BRICK_HEIGHT * level, 100]);
  }
  const roof = add('3001', [400, FLOOR_TOP + BRICK_HEIGHT * 4, 0]);
  const hanging = add('3024', [700, FLOOR_TOP + BRICK_HEIGHT * 3, 100]);
  for (let index = 0; index < 14; index++) add('3024', [-1300 + index * 200, FLOOR_TOP + 80, -1500]);
  return { world, roof, hanging };
}

describe('listSteps', () => {
  it('단계마다 새 브릭은 앞 단계나 같은 단계의 브릭에 붙어 있다', () => {
    const { world } = buildHouse();
    const placed = new Set<number>();

    for (const [index, step] of listSteps(world).entries()) {
      const before = new Set(placed);
      step.forEach(({ key }) => placed.add(key));
      for (const { key } of step) {
        const isHeld = world.neighborsOf(key).some((other) => before.has(other) || placed.has(other));
        expect(index === 0 || isHeld).toBe(true);
      }
    }
    expect(placed.size).toBe(world.solids.size);
  });

  it('처마에 매달린 것은 처마 다음에 나온다', () => {
    const { world, roof, hanging } = buildHouse();
    const stepOf = (key: number) => listSteps(world).findIndex((step) => step.some((brick) => brick.key === key));

    expect(stepOf(hanging)).toBeGreaterThan(stepOf(roof));
  });

  it('한 단계는 높이가 같고 12개를 넘지 않는다', () => {
    const { world } = buildHouse();

    for (const step of listSteps(world)) {
      expect(step.length).toBeLessThanOrEqual(12);
      expect(new Set(step.map(({ key }) => world.solids.get(key)?.bounds.low[1])).size).toBe(1);
    }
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
