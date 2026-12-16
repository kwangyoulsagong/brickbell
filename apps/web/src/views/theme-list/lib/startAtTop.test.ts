import { describe, expect, it } from 'vitest';
import { shouldStartAtTop } from './startAtTop';

describe('shouldStartAtTop', () => {
  it('새로고침으로 처음 그려지면 맨 위로 간다', () => {
    expect(shouldStartAtTop({ navigationType: 'reload', isFirstRender: true })).toBe(true);
  });

  it('뒤로 가기로 문서를 새로 받아 처음 그려지면 맨 위로 간다', () => {
    expect(shouldStartAtTop({ navigationType: 'back_forward', isFirstRender: true })).toBe(true);
  });

  it('주소로 새로 열면 이미 맨 위라 옮기지 않는다', () => {
    expect(shouldStartAtTop({ navigationType: 'navigate', isFirstRender: true })).toBe(false);
  });

  it('사이트 안에서 오가며 다시 그려지면 보던 자리를 둔다', () => {
    expect(shouldStartAtTop({ navigationType: 'reload', isFirstRender: false })).toBe(false);
  });

  it('열린 방법을 읽지 못하면 아무것도 하지 않는다', () => {
    expect(shouldStartAtTop({ navigationType: null, isFirstRender: true })).toBe(false);
  });
});
