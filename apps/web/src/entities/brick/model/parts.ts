import catalog from './parts.json';
import themes from './themes.json';
import { BRICK_KINDS, type BrickKind, type BrickPart } from './types';

export const BRICK_AUTHORS: readonly string[] = catalog.authors;

const PART_FOLDER = '/brick/parts';
export const brickFileUrl = (id: string) => `${PART_FOLDER}/${id}.bin`;
export const thumbnailUrl = (id: string) => `${PART_FOLDER}/${id}.webp`;

const isKind = (kind: string): kind is BrickKind => BRICK_KINDS.some(({ id }) => id === kind);

/** 많은 세트에 쓰인 것부터 나온다 */
export const BRICK_PARTS: readonly BrickPart[] = catalog.parts.flatMap(([id = '', name = '', kind = '']) =>
  isKind(kind) ? [{ id, name, kind }] : [],
);

const PARTS_BY_ID = new Map(BRICK_PARTS.map((part) => [part.id, part]));
export const findBrickPart = (id: string): BrickPart | null => PARTS_BY_ID.get(id) ?? null;
/** 바닥판은 바닥에만 놓는다 */
export const isBaseplate = (id: string) => findBrickPart(id)?.kind === 'baseplate';

export interface BrickTheme {
  name: string;
  slug: string;
  /** 카탈로그와 같은 묶음 */
  group: string;
  count: number;
}
export const BRICK_THEMES: readonly BrickTheme[] = themes;

/** 그 테마의 세트에 들어 있던 부품. 많이 쓰인 것부터 나온다 */
export async function loadThemeParts(slug: string): Promise<BrickPart[]> {
  const response = await fetch(`/brick/themes/${slug}.json`);
  if (!response.ok) throw new Error(`테마 목록을 받지 못했다: ${response.status} ${slug}`);
  const ids = (await response.json()) as string[];
  return ids.flatMap((id) => findBrickPart(id) ?? []);
}
