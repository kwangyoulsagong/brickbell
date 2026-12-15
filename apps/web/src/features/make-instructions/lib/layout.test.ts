import { describe, expect, it } from 'vitest';
import type { StepPage } from '../model/plan';
import { calloutSide, packSteps } from './drawPages';
import { arrowOf, convexHull } from './overlay';

const step = (thing: string, section = 0, assembly: StepPage['assembly'] = null): StepPage => ({
  kind: 'step',
  section,
  number: 1,
  assembly,
  thing,
  picture: { sceneId: 0, count: 1, freshFrom: 0 },
  callouts: [],
});

describe('packSteps', () => {
  it('한 쪽에 두 단계까지 담고, 만드는 것이 바뀌면 새 쪽을 연다', () => {
    const sheets = packSteps([step('a'), step('a'), step('a'), step('b'), step('c'), step('c')]);

    expect(sheets.map((sheet) => sheet.map(({ thing }) => thing).join(''))).toEqual(['aa', 'a', 'b', 'cc']);
  });

  it('본체에서 단계가 하나뿐인 곳끼리는 한 쪽에 같이 담는다', () => {
    const sheets = packSteps([step('a'), step('b'), step('c'), step('d'), step('d')]);

    expect(sheets.map((sheet) => sheet.map(({ thing }) => thing).join(''))).toEqual(['ab', 'c', 'dd']);
  });

  it('덩어리 단계는 하나뿐이어도 다른 것과 같은 쪽에 담지 않는다', () => {
    const wall = { id: 2, name: '벽', count: 2 };
    const sheets = packSteps([step('a2', 0, wall), step('b')]);

    expect(sheets).toHaveLength(2);
  });

  it('섹션이 바뀌면 같은 것을 만들어도 새 쪽이다', () => {
    expect(packSteps([step('a', 0), step('a', 1)])).toHaveLength(2);
  });
});

describe('calloutSide', () => {
  const callout = { width: 224, height: 174 };
  const picture = { width: 600, height: 450 };

  it('새 브릭이 왼쪽 위에 있으면 오른쪽으로 옮긴다', () => {
    expect(calloutSide({ left: 40, top: 100, right: 120, bottom: 200 }, callout, picture, 88)).toBe('right');
  });

  it('양쪽 다 가리면 그림 아래에 둔다', () => {
    expect(calloutSide({ left: 40, top: 100, right: 560, bottom: 200 }, callout, picture, 88)).toBe('below');
  });

  it('가리지 않으면 왼쪽 위다', () => {
    expect(calloutSide({ left: 250, top: 300, right: 350, bottom: 400 }, callout, picture, 88)).toBe('left');
  });
});

describe('overlay', () => {
  it('위에서 끼우는 덩어리는 화살표가 위에서 아래로 온다', () => {
    const { from, to } = arrowOf({ body: [{ low: [0, 0, 0], high: [200, 240, 200] }], toward: [0, -1, 0] });

    expect(from[1]).toBeGreaterThan(to[1]);
    expect(to[1]).toBeGreaterThan(240);
    expect([from[0], from[2]]).toEqual([100, 100]);
  });

  it('볼록 다각형은 안쪽 점을 뺀다', () => {
    const hull = convexHull([
      [0, 0],
      [10, 0],
      [10, 10],
      [0, 10],
      [5, 5],
    ]);

    expect(hull).toHaveLength(4);
    expect(hull).not.toContainEqual([5, 5]);
  });
});
