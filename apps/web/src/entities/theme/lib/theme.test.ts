import { describe, expect, it } from 'vitest';
import { formatYears } from './formatYears';
import { parseSort, parseSubTheme, themePath } from './themeAddress';

describe('themeAddress', () => {
  it('최신순은 주소에 남기지 않는다', () => {
    expect(themePath({ slug: 'castle' })).toBe('/themes/castle');
    expect(themePath({ slug: 'castle', sort: 'OLDEST' })).toBe('/themes/castle?sort=oldest');
  });

  it.each([undefined, 'price', ['oldest', 'oldest']])('모르는 정렬 %s 은 최신순으로 본다', (param) => {
    expect(parseSort(param)).toBe('NEWEST');
  });

  it('하위 테마와 정렬을 같이 적는다', () => {
    expect(themePath({ slug: 'castle', sort: 'OLDEST', subTheme: 187 })).toBe('/themes/castle?sub=187&sort=oldest');
  });

  it.each([undefined, '', '0', '-1', '1.5', 'abc', '99999999999', ['1', '2']])(
    '번호가 아닌 하위 테마 %s 는 전체로 본다',
    (param) => {
      expect(parseSubTheme(param)).toBeNull();
    },
  );

  it('주소의 하위 테마를 읽는다', () => {
    expect(parseSubTheme('566')).toBe(566);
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
