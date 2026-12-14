import { describe, expect, it } from 'vitest';
import { brickToneAt } from './brickTone';

describe('brickToneAt', () => {
  it('옆 테마와 색이 겹치지 않는다', () => {
    const tones = Array.from({ length: 20 }, (_, index) => brickToneAt(index));

    expect(tones.some((tone, index) => tone === tones[index + 1])).toBe(false);
  });
});
