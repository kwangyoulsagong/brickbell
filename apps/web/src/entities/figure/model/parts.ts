import catalog from './parts.json';
import { FIGURE_SHAPE } from './shapeSetting';
import { BODY_ROLES, HANDHELD_GROUPS, PART_KINDS, type FigurePart, type HandheldGroup, type PartKind } from './types';

export const LDRAW_AUTHORS: readonly string[] = catalog.authors;

const PART_FOLDER = '/figure/parts';
export const partMeshUrl = (id: string) => `${PART_FOLDER}/${id}.bin`;

interface ListedPart {
  id: string;
  name: string;
  kind: string;
  group?: string;
  isClear?: boolean;
  rests?: boolean;
  covers?: string[];
}

const isPartKind = (kind: string): kind is PartKind => PART_KINDS.some((known) => known === kind);

const LDRAW_PARTS: readonly FigurePart[] = (catalog.parts as readonly ListedPart[]).flatMap(
  ({ id, name, kind, group: groupName, isClear, rests, covers = [] }) => {
    if (!isPartKind(kind)) return [];
    const group = HANDHELD_GROUPS.find((known) => known === groupName);
    const part: FigurePart = { id, name, kind, thumbnail: `${PART_FOLDER}/${id}.webp` };
    if (group) part.group = group;
    if (isClear) part.isClear = true;
    if (rests) part.rests = true;
    if (covers.length > 0) part.covers = BODY_ROLES.filter((role) => covers.includes(role));
    return [part];
  },
);

const basic = (kind: PartKind, names: Record<string, string>, group?: HandheldGroup): FigurePart[] =>
  Object.entries(names).map(([id, name]) => ({ id, name, kind, ...(group ? { group } : {}), thumbnail: null }));

/** 인형 모양일 때 쓴다. 모양은 lib/dollShape 에 있다 */
const DOLL_PARTS: readonly FigurePart[] = [
  ...basic('hair', {
    'doll-short': '짧은 머리',
    'doll-long': '긴 머리',
    'doll-bun': '묶은 머리',
    'doll-curly': '곱슬머리',
  }),
  ...basic('headwear', { 'doll-cap': '챙 모자', 'doll-beanie': '털모자', 'doll-cone': '고깔', 'doll-crown': '왕관' }),
  ...basic('neckwear', { 'doll-cape': '망토', 'doll-scarf': '목도리', 'doll-bag': '배낭', 'doll-bow': '나비넥타이' }),
  ...basic('handheld', { 'doll-candy': '막대 사탕' }, 'food'),
  ...basic('handheld', { 'doll-book': '책', 'doll-flower': '꽃', 'doll-flag': '깃발' }, 'tool'),
];

export const FIGURE_PARTS = FIGURE_SHAPE === 'doll' ? DOLL_PARTS : LDRAW_PARTS;

const PARTS_BY_ID = new Map(FIGURE_PARTS.map((part) => [part.id, part]));

export function findPart(id: string | null): FigurePart | null {
  return (id && PARTS_BY_ID.get(id)) || null;
}
