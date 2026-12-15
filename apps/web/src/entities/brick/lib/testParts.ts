import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import type { Brick } from '../model/types';
import { readBrickFile, type BrickShape } from './brickFile';
import { solidOf } from './solid';
import type { Steps } from './turns';

/** 테스트에서만 쓴다. 실제 부품 파일로 확인한다 */
export const PARTS_FOLDER = join(import.meta.dirname, '../../../../public/brick/parts');
const shapes = new Map<string, BrickShape>();

export function shapeOf(id: string): BrickShape {
  const known = shapes.get(id);
  if (known) return known;
  const raw = gunzipSync(readFileSync(join(PARTS_FOLDER, `${id}.bin`)));
  const shape = readBrickFile(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer);
  shapes.set(id, shape);
  return shape;
}

let nextKey = 1;
export const brickAt = (part: string, at: Steps, turn = 0): Brick => ({ key: nextKey++, part, color: '4', at, turn });
export const solidAt = (part: string, at: Steps, turn = 0) =>
  solidOf(brickAt(part, at, turn), shapeOf(part), part === '3867');
