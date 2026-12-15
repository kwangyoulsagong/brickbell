import { describe, expect, it } from 'vitest';
import { findGrip, placeInHand } from './grip.ts';
import type { Point, Triangle } from '../ldraw/ldraw.ts';

const line = (from: Point, to: Point): Triangle[] => [[from, to, to]];
const round = (point: Point) => point.map((value) => Math.round(value) + 0);

describe('findGrip', () => {
  it('짧은 손잡이의 가운데를 쥐고 날이 위를 본다', () => {
    // LDraw 는 아래가 +y 라서 날 끝이 -y 다
    const blade = line([0, -80, 0], [0, 20, 0]);
    const grip = findGrip(blade, [{ start: [0, 0, 0], end: [0, 20, 0] }]);

    expect(grip?.at).toEqual([0, 10, 0]);
    expect(round(placeInHand([0, -80, 0], grip ?? {}))).toEqual([0, 90, 0]);
  });

  it('누워 있는 손잡이는 세운다', () => {
    const grip = findGrip(line([0, 0, 0], [0, 0, 60]), [{ start: [0, 0, 0], end: [0, 0, 20] }]);

    expect(round(placeInHand([0, 0, 60], grip ?? {}))).toEqual([0, 50, 0]);
  });

  it('긴 창은 바닥을 뚫지 않게 아래쪽을 쥔다', () => {
    const spear = line([0, -100, 0], [0, 100, 0]);
    const grip = findGrip(spear, [{ start: [0, -100, 0], end: [0, 100, 0] }]);
    const heights = [-100, 100].map((y) => placeInHand([0, y, 0], grip ?? {})[1]);

    expect(Math.min(...heights)).toBeCloseTo(-46);
  });

  it('쥘 막대가 없으면 사람이 정해야 한다', () => {
    expect(findGrip(line([0, 0, 0], [1, 1, 1]), [])).toBeNull();
  });
});
