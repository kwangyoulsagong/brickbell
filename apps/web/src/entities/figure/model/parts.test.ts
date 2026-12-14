import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { FIGURE_PARTS } from './parts';
import { FIGURE_THEMES } from './themes';
import type { FigurePart } from './types';

const PUBLIC = join(import.meta.dirname, '../../../../public');
const FOLDER = join(PUBLIC, 'figure/parts');
/** 작품과 인물 이름. 부품 이름에 하나라도 있으면 캐릭터 전용이다 — legal.md §3 */
const CHARACTERS =
  /\bSW\b|star wars|vader|trooper|mandalorian|jedi|batman|batgirl|catwoman|iron man|wolverine|ninja turtle|uruk|rohan|orc\b|na'vi|kylo|obi wan|minecraft|simpson|muppet/i;
/** 총은 흔한 모양만 넣는다. 작품에 나오는 총은 이름에 작품이 없어서 번호로 막는다 */
const FRANCHISE_GUNS = ['57899', '58247', '62885', '92738', '13952', '17010', '44709', '61190a'];

describe('피겨 부품 목록', () => {
  it('캐릭터 전용 부품과 작품에 나오는 총이 없다', () => {
    const isLicensed = ({ id, name }: FigurePart) => CHARACTERS.test(name) || FRANCHISE_GUNS.includes(id);
    expect(FIGURE_PARTS.filter(isLicensed)).toEqual([]);
  });

  it('번호가 겹치지 않고, 부품마다 모양 파일과 작은 그림이 있다', () => {
    expect(new Set(FIGURE_PARTS.map(({ id }) => id)).size).toBe(FIGURE_PARTS.length);
    const missing = FIGURE_PARTS.filter(
      ({ id, thumbnail }) =>
        !existsSync(join(FOLDER, `${id}.bin`)) || !thumbnail || !existsSync(join(PUBLIC, thumbnail)),
    );
    expect(missing).toEqual([]);
  });

  it('목록에 없는 부품 파일이 남아 있지 않다', () => {
    const ids = new Set(FIGURE_PARTS.map(({ id }) => id));
    expect(readdirSync(FOLDER).filter((file) => !ids.has(file.replace(/\.\w+$/, '')))).toEqual([]);
  });

  it('주제에 미니피겨라는 말이 없다', () => {
    expect(FIGURE_THEMES.filter((theme) => /미니피[겨규]/.test(theme))).toEqual([]);
  });
});
