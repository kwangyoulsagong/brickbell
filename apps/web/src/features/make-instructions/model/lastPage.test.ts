import { describe, expect, it } from 'vitest';
import { lastPageOf, pageIndexOf } from './lastPage';
import type { InstructionPlan } from './plan';

const plan = {
  pages: [],
  orders: new Map(),
  brickCount: 0,
  sections: [
    { name: '1부', brickCount: 1, parts: [], firstPage: 0, pageCount: 5 },
    { name: '2부', brickCount: 1, parts: [], firstPage: 5, pageCount: 4 },
  ],
} satisfies InstructionPlan;

describe('마지막에 본 장', () => {
  it('섹션과 그 안의 몇째 장으로 기억하고 되찾는다', () => {
    const last = lastPageOf(plan, 7);

    expect(last).toEqual({ section: 1, offset: 2 });
    expect(pageIndexOf(plan, last)).toBe(7);
  });

  it('그 장이 없어졌으면 그 섹션의 첫 장을 연다', () => {
    expect(pageIndexOf(plan, { section: 1, offset: 9 })).toBe(5);
  });

  it('섹션도 없어졌거나 기억이 없으면 맨 첫 장을 연다', () => {
    expect(pageIndexOf(plan, { section: 4, offset: 0 })).toBe(0);
    expect(pageIndexOf(plan, null)).toBe(0);
  });
});
