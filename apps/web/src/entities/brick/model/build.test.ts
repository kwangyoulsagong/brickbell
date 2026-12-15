import { describe, expect, it } from 'vitest';
import {
  addAssembly,
  addBrick,
  assemblyPart,
  canCutStep,
  canPlaceInto,
  canSplitSection,
  countBuild,
  cutStep,
  deleteAssembly,
  innerFirst,
  placeOfStep,
  splitOff,
  splitSection,
} from './build';
import type { Scene, SceneBrick } from './types';

let nextKey = 1;
const brick = (part = '3001', step = 0): SceneBrick => ({
  key: nextKey++,
  part,
  color: '4',
  at: [0, 0, 0],
  turn: 0,
  step,
});
const scene = (id: number, bricks: SceneBrick[], steps = 1): Scene => ({
  id,
  name: id === 0 ? '본체' : `덩어리 ${id}`,
  bricks,
  sections: [{ name: '1부', steps }],
});
const many = (count: number) => Array.from({ length: count }, () => brick());

describe('브릭 수', () => {
  it('탑(300개)을 네 번 끼우면 1,200개가 늘고, 탑에 하나를 더하면 4개가 는다', () => {
    const tower = scene(1, many(300));
    const main = scene(0, [brick('3867'), ...[1, 2, 3, 4].map(() => brick(assemblyPart(1)))]);

    expect(countBuild([main, tower])).toBe(1 + 1_200);
    expect(countBuild([main, { ...tower, bricks: [...tower.bricks, brick()] }])).toBe(1 + 1_204);
  });

  it('아무 데도 끼우지 않은 덩어리는 한 벌로 센다', () => {
    expect(countBuild([scene(0, many(2)), scene(1, many(5))])).toBe(7);
  });
});

describe('덩어리 끼우기', () => {
  const window = scene(2, many(3));
  const wall = scene(1, [brick(), brick(assemblyPart(2))]);
  const main = scene(0, [brick(assemblyPart(1))]);
  const scenes = [main, wall, window];

  it('자기 자신이나 자기를 넣은 덩어리 안에는 끼울 수 없다', () => {
    expect(canPlaceInto(scenes, 1, 1)).toBe(false);
    expect(canPlaceInto(scenes, 2, 1)).toBe(false);
    expect(canPlaceInto(scenes, 0, 2)).toBe(true);
  });

  it('안쪽 덩어리가 먼저 온다', () => {
    expect(innerFirst(scenes).map(({ id }) => id)).toEqual([2, 1, 0]);
  });

  it('끼운 곳이 있는 덩어리는 지우지 않는다', () => {
    expect(deleteAssembly(scenes, 2)).toHaveLength(3);
    expect(deleteAssembly([main, scene(3, [])], 3)).toHaveLength(1);
  });

  it('따로 떼면 그곳만 새 덩어리가 되고 다른 곳은 그대로다', () => {
    const twice = scene(0, [brick(assemblyPart(1)), brick(assemblyPart(1))]);
    const first = twice.bricks[0];
    const split = splitOff([twice, wall, window], 0, first?.key ?? 0, () => nextKey++);

    const parts = split?.scenes[0]?.bricks.map(({ part }) => part);

    expect(parts).toEqual([assemblyPart(split?.id ?? -1), assemblyPart(1)]);
    expect(split?.scenes.find(({ id }) => id === split.id)?.name).toBe('덩어리 1 복사');
  });

  it('새 덩어리는 가장 큰 번호 다음 이름이다', () => {
    const { scenes: added, id } = addAssembly(scenes);
    expect(added.find((known) => known.id === id)?.name).toBe('덩어리 3');
  });
});

describe('단계와 섹션', () => {
  it('마지막 단계에 브릭이 있을 때만 끊는다', () => {
    const main = scene(0, [brick('3001', 0)]);
    expect(canCutStep(main, 0)).toBe(true);

    const [cut] = cutStep([main], 0);

    expect(cut && canCutStep(cut, 1)).toBe(false);
    expect(cut?.sections[0]?.steps).toBe(2);
  });

  it('섹션을 나누면 단계 번호는 섹션마다 1 부터 다시 센다', () => {
    const main = scene(0, [brick('3001', 0), brick('3001', 1)], 2);
    expect(canSplitSection(main, 1)).toBe(true);

    const [split] = splitSection([main], 0, 1);

    expect(split?.sections).toEqual([
      { name: '1부', steps: 2 },
      { name: '2부', steps: 1 },
    ]);
    expect(split && placeOfStep(split, 2)).toEqual({ section: 1, step: 0, steps: 1, first: 2 });
    expect(split && canSplitSection(split, 2)).toBe(false);
  });

  it('지난 단계 뒤에서 나누면 뒤 단계가 새 섹션으로 간다', () => {
    const main = scene(0, [brick('3001', 0), brick('3001', 1), brick('3001', 2)], 3);

    const [split] = splitSection([main], 0, 0);

    expect(split?.sections.map(({ steps }) => steps)).toEqual([1, 2]);
  });

  it('브릭을 더하면 지금 단계에 들어간다', () => {
    const [main] = addBrick([scene(0, [], 3)], 0, brick('3001', 2));
    expect(main?.bricks[0]?.step).toBe(2);
  });
});
