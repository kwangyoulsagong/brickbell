import type { BrickDraft } from './types';
import { BASEPLATE_COLOR, DEFAULT_COLOR, findColor } from './colors';
import { findBrickPart } from './parts';

export interface SavedBuild {
  bricks: BrickDraft[];
  color: string;
}

/** 2026-12-15 맥에서 8,500개를 CPU 4배 느리게 돌려 재고 정했다 */
export const BRICK_LIMIT = 10_000;
const TURN_COUNT = 24;

const FIRST_BASEPLATE = '3867';
/** 바닥판은 윗면이 원점이고 두께가 1.6mm 다 */
const BASEPLATE_THICKNESS = 40;

export const FIRST_BUILD: SavedBuild = {
  bricks: [{ part: FIRST_BASEPLATE, color: BASEPLATE_COLOR, at: [0, BASEPLATE_THICKNESS, 0], turn: 0 }],
  color: DEFAULT_COLOR,
};

type SavedBrick = [part: string, color: string, x: number, y: number, z: number, turn: number];

export function writeBuild({ bricks, color }: SavedBuild): string {
  const rows = bricks.map(({ part, color: paint, at, turn }): SavedBrick => [part, paint, ...at, turn]);
  return JSON.stringify({ bricks: rows, color });
}

/** 목록에서 내린 부품과 알아볼 수 없는 줄은 버린다 */
function readBrick(row: unknown): BrickDraft[] {
  if (!Array.isArray(row)) return [];
  const [part, color, x, y, z, turn] = row as unknown[];
  if (typeof part !== 'string' || typeof color !== 'string' || !findBrickPart(part) || !findColor(color)) return [];
  const numbers = [x, y, z, turn].filter((value) => Number.isInteger(value)) as number[];
  const [atX, atY, atZ, turnIndex] = numbers;
  if (atX === undefined || atY === undefined || atZ === undefined || turnIndex === undefined) return [];
  if (turnIndex < 0 || turnIndex >= TURN_COUNT) return [];
  return [{ part, color, at: [atX, atY, atZ], turn: turnIndex }];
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
  if (typeof parsed !== 'object' || parsed === null || !('bricks' in parsed) || !Array.isArray(parsed.bricks)) {
    return FIRST_BUILD;
  }
  const bricks = parsed.bricks.flatMap(readBrick).slice(0, BRICK_LIMIT);
  const color = 'color' in parsed && typeof parsed.color === 'string' ? parsed.color : DEFAULT_COLOR;
  return { bricks, color: findColor(color) ? color : DEFAULT_COLOR };
}
