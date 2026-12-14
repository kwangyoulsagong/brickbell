import { describe, expect, it } from 'vitest';
import { FIGURE_THEMES } from '../model/themes';
import { todaysTheme } from './todaysTheme';

const at = (time: string) => todaysTheme(new Date(time));

describe('todaysTheme', () => {
  it('한국에서 같은 날이면 새벽이든 밤이든 같다', () => {
    expect(at('2026-12-14T00:00:00+09:00')).toBe(at('2026-12-14T23:59:59+09:00'));
  });

  it('한국 자정이 지나면 바뀐다', () => {
    expect(at('2026-12-14T23:59:59+09:00')).not.toBe(at('2026-12-15T00:00:00+09:00'));
  });

  it('예순 날 동안 겹치지 않는다', () => {
    const start = Date.parse('2026-12-14T12:00:00+09:00');
    const themes = Array.from({ length: 60 }, (_, day) => todaysTheme(new Date(start + day * 86_400_000)));

    expect(new Set(themes).size).toBe(60);
    expect(FIGURE_THEMES).toHaveLength(60);
  });
});
