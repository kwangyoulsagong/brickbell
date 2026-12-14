import { describe, expect, it } from 'vitest';
import { findThemes } from './findThemes';

const THEMES = [
  { name: '반지의 제왕과 호빗', sourceName: 'The Hobbit and Lord of the Rings' },
  { name: '해리 포터', sourceName: 'Harry Potter' },
  { name: '포켓몬', sourceName: 'Pokémon' },
];

const namesFor = (keyword: string) => findThemes(THEMES, keyword).map(({ name }) => name);

describe('findThemes', () => {
  it.each([
    ['반지', '반지의 제왕과 호빗'],
    ['ring', '반지의 제왕과 호빗'],
    ['해리', '해리 포터'],
    ['해리포터', '해리 포터'],
    ['HARRY p', '해리 포터'],
    ['pokemon', '포켓몬'],
    ['포켓몬'.normalize('NFD'), '포켓몬'],
  ])('%s 으로 찾는다', (keyword, name) => {
    expect(namesFor(keyword)).toEqual([name]);
  });

  it('맞는 것이 없으면 비어 있다', () => {
    expect(namesFor('반지원정대')).toEqual([]);
  });

  it('빈칸만 적으면 전부 보여준다', () => {
    expect(namesFor('  ')).toHaveLength(THEMES.length);
  });
});
