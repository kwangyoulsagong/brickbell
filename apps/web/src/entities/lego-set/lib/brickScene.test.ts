import { describe, expect, it } from 'vitest';
import { pickDrawing } from './brickScene';

const THEME_WITHOUT_SCENE = 'brickheadz';
const PLAIN_DRAWINGS = ['wideStack', 'stairs', 'gate'];

const drawingOf = (name: string, themeSlug = THEME_WITHOUT_SCENE) =>
  pickDrawing({ setNumber: '10305', name, themeSlug });

describe('pickDrawing', () => {
  it.each([
    ['Cargo Train', 'train'],
    ["Lion Knights' Castle", 'castle'],
    ["Poe's X-wing Fighter", 'rocket'],
    ['Parisian Café', 'town'],
  ])('이름의 단어로 장면을 고른다: %s', (name, drawing) => {
    expect(drawingOf(name)).toBe(drawing);
  });

  it.each(['Carnage', 'Transport', 'Car-Go'])('단어의 일부만 같으면 고르지 않는다: %s', (name) => {
    expect(PLAIN_DRAWINGS).toContain(drawingOf(name));
  });

  it('단어가 여러 개면 맨 뒤의 것을 쓴다', () => {
    expect(drawingOf('Train Ferry')).toBe('ship');
    expect(drawingOf('Car Truck Boat')).toBe('ship');
  });

  it('긴 말을 짧은 말보다 먼저 본다', () => {
    expect(drawingOf('Tree House')).toBe('tree');
  });

  it('맞는 단어가 없으면 테마의 장면을 쓴다', () => {
    expect(['rocket', 'planet']).toContain(drawingOf('Darth Vader', 'star-wars'));
    expect(drawingOf('Black Seas Barracuda', 'pirates')).toBe('ship');
  });

  it('이름보다 테마를 먼저 보지 않는다', () => {
    expect(drawingOf('Cargo Train', 'star-wars')).toBe('train');
  });

  it('테마로 고를 때는 세트 번호에 따라 그림이 나뉜다', () => {
    const numbers = Array.from({ length: 40 }, (_, index) => String(75000 + index * 25));
    const drawingsIn = (themeSlug: string) =>
      new Set(numbers.map((setNumber) => pickDrawing({ setNumber, name: 'Boba Fett', themeSlug })));

    expect(drawingsIn('star-wars')).toEqual(new Set(['rocket', 'planet']));
    expect(drawingsIn(THEME_WITHOUT_SCENE)).toEqual(new Set(PLAIN_DRAWINGS));
  });
});
