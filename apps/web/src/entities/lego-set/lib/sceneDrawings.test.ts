import { describe, expect, it } from 'vitest';
import { DRAWING_NAMES, rowsOf } from './sceneDrawings';

describe('rowsOf', () => {
  it('그림 열여섯 장이 모두 열두 줄이고 서로 다르다', () => {
    const drawings = DRAWING_NAMES.map(rowsOf);

    expect(drawings).toHaveLength(16);
    expect(drawings.every((rows) => rows.length === 12)).toBe(true);
    expect(new Set(drawings.map((rows) => JSON.stringify(rows))).size).toBe(16);
  });

  it('브릭의 가운데에 길이 0 인 선을 놓는다', () => {
    expect(rowsOf('rocket')[0]).toEqual({
      main: 'M187.5 12.5h0',
      accent: '',
      ground: '',
      studs: 'M187.5 12.5h0',
      stars: 'M62.5 12.5h0M312.5 12.5h0',
    });
  });
});
