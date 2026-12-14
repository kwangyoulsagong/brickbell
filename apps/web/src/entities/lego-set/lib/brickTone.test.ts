import { describe, expect, it } from 'vitest';
import { BRICK_TONES, pickTone } from './brickTone';

describe('pickTone', () => {
  it('같은 세트 번호는 언제나 같은 색이다', () => {
    expect(pickTone('10305')).toBe(pickTone('10305'));
  });

  it('번호가 이어지는 세트 여덟 개는 색이 모두 다르다', () => {
    const tones = ['75450', '75451', '75452', '75453', '75454', '75455', '75456', '75457'].map(pickTone);

    expect(new Set(tones).size).toBe(BRICK_TONES.length);
  });
});
