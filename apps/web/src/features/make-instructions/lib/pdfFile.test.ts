import { describe, expect, it } from 'vitest';
import { writePdf } from './pdfFile';

const decoder = new TextDecoder('latin1');

describe('writePdf', () => {
  it('쪽마다 그림이 하나씩 들어가고, 목차의 자리가 실제 위치와 맞는다', async () => {
    const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xd9]);
    const text = decoder.decode(
      await writePdf([
        { jpeg, width: 2, height: 3 },
        { jpeg, width: 2, height: 3 },
      ]).arrayBuffer(),
    );

    expect(text.startsWith('%PDF-1.4')).toBe(true);
    expect(text).toContain('/Count 2');
    const table = Number(/startxref\n(\d+)/.exec(text)?.[1]);
    expect(text.slice(table, table + 4)).toBe('xref');
    const firstOffset = Number(/0000000000 65535 f \n(\d{10})/.exec(text)?.[1]);
    expect(text.slice(firstOffset, firstOffset + 7)).toBe('1 0 obj');
  });
});
