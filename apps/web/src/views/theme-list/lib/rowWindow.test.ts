import { describe, expect, it } from 'vitest';
import { calculateRowHeight, calculateRowWindow } from './rowWindow';

describe('calculateRowHeight', () => {
  it('PC 4열은 카드 300.5 에 간격 16 을 더한다', () => {
    expect(calculateRowHeight({ listWidth: 1032, columnCount: 4, gap: 16 })).toBe(316.5);
  });

  it('모바일 2열은 카드 245.75 에 간격 12 를 더한다', () => {
    expect(calculateRowHeight({ listWidth: 358, columnCount: 2, gap: 12 })).toBe(257.75);
  });
});

describe('calculateRowWindow', () => {
  const base = { rowHeight: 300, rowCount: 40, viewportHeight: 900, overscanRows: 3 };

  it('목록이 화면 아래에서 시작하면 첫 줄부터 그린다', () => {
    const window = calculateRowWindow({ ...base, listTop: 400 });

    expect(window).toEqual({ firstRow: 0, endRow: 5, paddingTop: 0, paddingBottom: 35 * 300 });
  });

  it('가운데에서는 보이는 줄과 위아래 세 줄만 그린다', () => {
    const window = calculateRowWindow({ ...base, listTop: -3000 });

    expect(window).toEqual({ firstRow: 7, endRow: 16, paddingTop: 7 * 300, paddingBottom: 24 * 300 });
  });

  it('끝에서는 마지막 줄을 넘지 않는다', () => {
    const window = calculateRowWindow({ ...base, listTop: -11700 });

    expect(window).toEqual({ firstRow: 36, endRow: 40, paddingTop: 36 * 300, paddingBottom: 0 });
  });

  it('목록 전체가 화면 위로 지나가도 범위가 거꾸로 되지 않는다', () => {
    const window = calculateRowWindow({ ...base, listTop: -50000 });

    expect(window.firstRow).toBe(window.endRow);
    expect(window.paddingTop + window.paddingBottom).toBe(40 * 300);
  });
});
