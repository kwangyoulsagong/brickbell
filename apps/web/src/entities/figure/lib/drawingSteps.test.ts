import { describe, expect, it } from 'vitest';
import type { FigureOperation } from '../model/types';
import { drawingSteps, STEP_LIMIT } from './drawingSteps';

const BLUE = '#1e5aa8';
const PINK = '#d3359d';
const stroke = (color: string): FigureOperation => ({
  type: 'stroke',
  color,
  width: 26,
  isMirrored: false,
  points: [[0, 0]],
});
const star: FigureOperation = { type: 'sticker', color: PINK, size: 150, isMirrored: false, sticker: '별', at: [0, 0] };
const word: FigureOperation = { type: 'word', color: BLUE, size: 130, word: '안녕', at: [0, 0] };

describe('drawingSteps', () => {
  it('이어 그린 같은 색 선은 한 단계다', () => {
    expect(drawingSteps([stroke(BLUE), stroke(BLUE), star, word])).toEqual([
      { label: '파랑 선', operationCount: 2 },
      { label: '분홍 별', operationCount: 3 },
      { label: '"안녕"', operationCount: 4 },
    ]);
  });

  it('아무리 많이 그려도 여섯 단계를 넘지 않고 마지막은 완성한 모습이다', () => {
    const operations = Array.from({ length: 41 }, (_, index) => stroke(index % 2 ? BLUE : PINK));
    const steps = drawingSteps(operations);

    expect(steps).toHaveLength(STEP_LIMIT);
    expect(steps.at(-1)?.operationCount).toBe(41);
  });

  it('많이 그린 단계는 남기고 작은 것부터 합친다', () => {
    const long = Array.from({ length: 20 }, () => stroke(BLUE));
    const steps = drawingSteps([...long, star, word, star, word, star, word]);

    expect(steps[0]).toEqual({ label: '파랑 선', operationCount: 20 });
    expect(steps.filter(({ label }) => label === '이어서')).toHaveLength(1);
  });

  it('그린 것이 없으면 단계도 없다', () => {
    expect(drawingSteps([])).toEqual([]);
  });
});
