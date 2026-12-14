import { describe, expect, it } from 'vitest';
import { findThemes } from './findThemes';

const THEMES = [{ name: 'The Hobbit and Lord of the Rings' }, { name: 'Harry Potter' }, { name: 'Pokémon' }];

const namesFor = (keyword: string) => findThemes(THEMES, keyword).map(({ name }) => name);

describe('findThemes', () => {
  it.each([
    ['ring', 'The Hobbit and Lord of the Rings'],
    ['HARRY p', 'Harry Potter'],
    ['harrypotter', 'Harry Potter'],
    ['pokemon', 'Pokémon'],
  ])('%s 으로 찾는다', (keyword, name) => {
    expect(namesFor(keyword)).toEqual([name]);
  });

  it('맞는 것이 없으면 비어 있다', () => {
    expect(namesFor('반지')).toEqual([]);
  });

  it('빈칸만 적으면 전부 보여준다', () => {
    expect(namesFor('  ')).toHaveLength(THEMES.length);
  });
});
