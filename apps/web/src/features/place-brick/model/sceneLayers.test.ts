import { describe, expect, it } from 'vitest';
import type { Scene, SceneBrick } from '@/entities/brick';
import { rulesFor, sortBricks } from './sceneLayers';

const brick = (key: number, step: number): SceneBrick => ({
  key,
  part: '3001',
  color: '4',
  at: [0, 0, 0],
  turn: 0,
  step,
});
/** 1부는 단계 0~1, 2부는 단계 2~3 */
const castle: Scene = {
  id: 0,
  name: '본체',
  bricks: [brick(1, 0), brick(2, 1), brick(3, 2), brick(4, 3)],
  sections: [
    { name: '1부', steps: 2 },
    { name: '2부', steps: 2 },
  ],
};

describe('그리는 방법 나누기', () => {
  it('2부의 첫 단계를 보면 1부는 단순하게, 뒤 단계는 흐리게 그린다', () => {
    const sorted = sortBricks({ scene: castle, step: 2, hidesOthers: false });

    expect(sorted.before.map(({ key }) => key)).toEqual([1, 2]);
    expect(sorted.current.map(({ key }) => key)).toEqual([3]);
    expect(sorted.later.map(({ key }) => key)).toEqual([4]);
  });

  it('다른 섹션을 숨기면 지금 섹션만 그린다', () => {
    const sorted = sortBricks({ scene: castle, step: 2, hidesOthers: true });

    expect([...sorted.before, ...sorted.later].map(({ key }) => key)).toEqual([4]);
  });
});

describe('붙이기와 고르기', () => {
  it('뒤 단계의 브릭에는 붙일 수 없고 고를 수도 없다', () => {
    const rules = rulesFor({ scene: castle, step: 2, hidesOthers: false });

    expect(rules.canHold(4)).toBe(false);
    expect(rules.canSelect(4)).toBe(false);
  });

  it('앞 섹션의 브릭 위에는 놓을 수 있지만 고를 수는 없다', () => {
    const rules = rulesFor({ scene: castle, step: 2, hidesOthers: false });

    expect(rules.canHold(1)).toBe(true);
    expect(rules.canSelect(1)).toBe(false);
  });

  it('숨긴 섹션에는 놓을 수 없다', () => {
    const rules = rulesFor({ scene: castle, step: 2, hidesOthers: true });

    expect(rules.canHold(1)).toBe(false);
    expect(rules.isHidden(1)).toBe(true);
  });
});
