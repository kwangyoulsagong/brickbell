import { describe, expect, it } from 'vitest';
import { formatYears } from './formatYears';
import { parseSort, themePath } from './themeAddress';

describe('themeAddress', () => {
  it('최신순은 주소에 남기지 않는다', () => {
    expect(themePath({ slug: 'castle', sort: 'NEWEST' })).toBe('/themes/castle');
    expect(themePath({ slug: 'castle', sort: 'OLDEST' })).toBe('/themes/castle?sort=oldest');
  });

  it.each([undefined, 'price', ['oldest', 'oldest']])('모르는 정렬 %s 은 최신순으로 본다', (param) => {
    expect(parseSort(param)).toBe('NEWEST');
  });

  it('주소의 오래된순을 읽는다', () => {
    expect(parseSort('oldest')).toBe('OLDEST');
  });
});

describe('formatYears', () => {
  it('두 해가 같으면 하나만 쓴다', () => {
    expect(formatYears(1978, 2025)).toBe('1978–2025');
    expect(formatYears(2021, 2021)).toBe('2021');
  });
});
