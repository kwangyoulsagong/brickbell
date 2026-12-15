import { describe, expect, it } from 'vitest';
import { FIRST_FILTER, readFilter, writeFilter } from './brickFilter';

describe('주소의 테마와 종류', () => {
  it('적은 그대로 읽고 쓴다', () => {
    const filter = readFilter(new URLSearchParams('theme=castle&kind=slope'));

    expect(filter).toEqual({ theme: 'castle', kind: 'slope' });
    expect(writeFilter(filter)).toBe('?theme=castle&kind=slope');
  });

  it('모르는 값이면 처음 상태다', () => {
    expect(readFilter(new URLSearchParams('theme=없는테마&kind=wheel'))).toEqual(FIRST_FILTER);
    expect(writeFilter(FIRST_FILTER)).toBe('');
  });
});
