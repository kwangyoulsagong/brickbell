import { describe, expect, it } from 'vitest';
import { brickToneOf } from './brickTone';

describe('brickToneOf', () => {
  it('같은 테마는 언제나 같은 색이고 테마끼리는 색이 나뉜다', () => {
    const tones = ['castle', 'city', 'town', 'pirates', 'star-wars', 'technic'].map(brickToneOf);

    expect(brickToneOf('castle')).toBe(tones[0]);
    expect(new Set(tones).size).toBeGreaterThan(3);
  });
});
