import { assemblyIdOf, contains, firstSections, MAIN_SCENE, NAME_LIMIT } from './build';
import { BASEPLATE_COLOR, DEFAULT_COLOR, findColor } from './colors';
import { findBrickPart } from './parts';
import type { BrickDraft, Scene, Section } from './types';

/** 장면의 브릭 한 줄. 번호는 읽을 때 붙인다 */
export type SavedBrick = BrickDraft & { step: number };

export interface SavedScene {
  id: number;
  name: string;
  bricks: SavedBrick[];
  sections: Section[];
}

export interface SavedBuild {
  scenes: SavedScene[];
  color: string;
}

/** 2026-12-15 맥에서 50,025개를 CPU 4배 느리게 돌려 재고 정했다. 끼운 덩어리 안의 브릭도 센다 */
export const BRICK_LIMIT = 50_000;
const TURN_COUNT = 24;
const VERSION = 2;
const MAIN_NAME = '본체';

const FIRST_BASEPLATE = '3867';
/** 바닥판은 윗면이 원점이고 두께가 1.6mm 다 */
const BASEPLATE_THICKNESS = 40;

export const FIRST_BUILD: SavedBuild = {
  scenes: [
    {
      id: MAIN_SCENE,
      name: MAIN_NAME,
      bricks: [{ part: FIRST_BASEPLATE, color: BASEPLATE_COLOR, at: [0, BASEPLATE_THICKNESS, 0], turn: 0, step: 0 }],
      sections: firstSections(),
    },
  ],
  color: DEFAULT_COLOR,
};

type BrickRow = [part: string, color: string, x: number, y: number, z: number, turn: number, step?: number];

export function writeBuild({ scenes, color }: SavedBuild | { scenes: readonly Scene[]; color: string }): string {
  const written = scenes.map(({ id, name, bricks, sections }) => ({
    id,
    name,
    sections: sections.map(({ name: title, steps }) => [title, steps]),
    bricks: bricks.map(({ part, color: paint, at, turn, step }): BrickRow => [part, paint, ...at, turn, step]),
  }));
  return JSON.stringify({ version: VERSION, scenes: written, color });
}

const isObject = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

/** 목록에서 내린 부품과 알아볼 수 없는 줄은 버린다. 덩어리 번호는 뒤에서 따로 본다 */
function readBrick(row: unknown): SavedBrick[] {
  if (!Array.isArray(row)) return [];
  const [part, color, x, y, z, turn, step = 0] = row as unknown[];
  if (typeof part !== 'string' || typeof color !== 'string' || !findColor(color)) return [];
  if (assemblyIdOf(part) === null && !findBrickPart(part)) return [];
  const numbers = [x, y, z, turn, step].filter((value) => Number.isInteger(value)) as number[];
  const [atX, atY, atZ, turnIndex, stepIndex] = numbers;
  if (atX === undefined || atY === undefined || atZ === undefined || turnIndex === undefined) return [];
  if (stepIndex === undefined || stepIndex < 0) return [];
  if (turnIndex < 0 || turnIndex >= TURN_COUNT) return [];
  return [{ part, color, at: [atX, atY, atZ], turn: turnIndex, step: stepIndex }];
}

function readSections(value: unknown): Section[] {
  if (!Array.isArray(value)) return firstSections();
  const sections = value.flatMap((row): Section[] => {
    if (!Array.isArray(row)) return [];
    const [name, steps] = row as unknown[];
    if (typeof name !== 'string' || !Number.isInteger(steps) || (steps as number) < 1) return [];
    return [{ name: name.slice(0, NAME_LIMIT), steps: steps as number }];
  });
  return sections.length > 0 ? sections : firstSections();
}

function readScene(value: unknown): SavedScene[] {
  if (!isObject(value) || !Number.isInteger(value.id) || typeof value.name !== 'string') return [];
  if (!Array.isArray(value.bricks)) return [];
  const sections = readSections(value.sections);
  const steps = sections.reduce((sum, section) => sum + section.steps, 0);
  const bricks = value.bricks
    .flatMap(readBrick)
    .slice(0, BRICK_LIMIT)
    .map((brick) => ({ ...brick, step: Math.min(brick.step, steps - 1) }));
  return [{ id: value.id as number, name: value.name.slice(0, NAME_LIMIT), bricks, sections }];
}

/** 없는 덩어리를 가리키거나 자기를 넣은 줄은 버린다 */
function dropBrokenAssemblies(scenes: SavedScene[]): SavedScene[] {
  const ids = new Set(scenes.map(({ id }) => id));
  const kept = scenes.map((scene) => ({ ...scene, bricks: [...scene.bricks] }));
  for (const scene of kept) {
    scene.bricks = scene.bricks.filter(({ part }) => {
      const child = assemblyIdOf(part);
      if (child === null) return true;
      if (!ids.has(child) || child === MAIN_SCENE) return false;
      return child !== scene.id && !contains(kept, child, scene.id);
    });
  }
  return kept;
}

/** BB-7 에서 저장한 것. 본체 하나, 단계 하나로 읽는다 */
function readFirstVersion(parsed: Record<string, unknown>): SavedBuild {
  const rows = Array.isArray(parsed.bricks) ? parsed.bricks : [];
  const bricks = rows
    .flatMap(readBrick)
    .filter(({ part }) => assemblyIdOf(part) === null)
    .map((brick) => ({ ...brick, step: 0 }));
  const [main] = FIRST_BUILD.scenes;
  return { scenes: main ? [{ ...main, bricks }] : [], color: DEFAULT_COLOR };
}

/** 저장한 적이 없거나 알아볼 수 없으면 처음 모습을 준다 */
export function readBuild(saved: string | null): SavedBuild {
  if (!saved) return FIRST_BUILD;
  let parsed: unknown;
  try {
    parsed = JSON.parse(saved);
  } catch {
    // 다른 프로그램이 고쳐 쓴 값이다. 새로 시작한다
    return FIRST_BUILD;
  }
  if (!isObject(parsed)) return FIRST_BUILD;
  const color = typeof parsed.color === 'string' && findColor(parsed.color) ? parsed.color : DEFAULT_COLOR;
  if (parsed.version !== VERSION) {
    if (!Array.isArray(parsed.bricks)) return FIRST_BUILD;
    return { ...readFirstVersion(parsed), color };
  }
  if (!Array.isArray(parsed.scenes)) return FIRST_BUILD;
  const scenes = dropBrokenAssemblies(parsed.scenes.flatMap(readScene));
  const unique = scenes.filter((scene, index) => scenes.findIndex(({ id }) => id === scene.id) === index);
  if (!unique.some(({ id }) => id === MAIN_SCENE)) return FIRST_BUILD;
  return { scenes: unique, color };
}
