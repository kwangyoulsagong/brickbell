import { FACES, FIGURE_COLORS, PAPER_COLOR, SKIN_COLORS, type Face } from './palette';
import { findPart } from './parts';
import { STICKER_NAMES } from './stickers';
import { PART_KINDS, PART_SLOTS, type FigureOperation, type PartKind, type PartSlot } from './types';

/** 이만큼 그리면 도안이 이미 빽빽하다. 저장 공간과 다시 그리는 시간도 여기서 묶인다 */
export const OPERATION_LIMIT = 300;
export const WORD_LENGTH_LIMIT = 8;

export interface FigurePicks {
  skin: string;
  face: Face;
  parts: Record<PartSlot, string | null>;
  /** 종류마다 기억해서 다른 부품으로 바꿔도 색이 남는다 */
  colors: Record<PartKind, string>;
}

export interface FigureDesign {
  operations: readonly FigureOperation[];
  picks: FigurePicks;
  /** 다시 뽑은 주제. 뽑은 날이 지나면 오늘의 주제로 돌아간다 */
  rolled: { theme: string; replaced: string } | null;
}

const colorNamed = (name: string) => FIGURE_COLORS.find((color) => color.name === name)?.value ?? '';

export const EMPTY_DESIGN: FigureDesign = {
  operations: [],
  picks: {
    skin: SKIN_COLORS[0]?.value ?? '',
    face: FACES[0],
    parts: {
      head: null,
      extra: null,
      skull: null,
      neck: null,
      arms: null,
      hips: null,
      legs: null,
      feet: null,
      hand: null,
      beside: null,
    },
    colors: {
      hair: colorNamed('갈색'),
      headwear: colorNamed('초록'),
      extra: colorNamed('주황'),
      skull: colorNamed('회색'),
      neckwear: colorNamed('주황'),
      arms: colorNamed('회색'),
      hips: colorNamed('파랑'),
      legs: colorNamed('파랑'),
      feet: colorNamed('검정'),
      handheld: colorNamed('회색'),
      beside: colorNamed('갈색'),
    },
  },
  rolled: null,
};

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isPoint = (value: unknown) =>
  Array.isArray(value) && value.length === 2 && value.every((number) => Number.isFinite(number));
const isDrawingColor = (value: unknown) =>
  value === PAPER_COLOR || FIGURE_COLORS.some((color) => color.value === value);

function isOperation(value: unknown): value is FigureOperation {
  if (!isRecord(value) || !isDrawingColor(value.color)) return false;
  switch (value.type) {
    case 'stroke':
      return (
        Number.isFinite(value.width) &&
        Array.isArray(value.points) &&
        value.points.length > 0 &&
        value.points.every(isPoint)
      );
    case 'sticker':
      return Number.isFinite(value.size) && isPoint(value.at) && STICKER_NAMES.some((name) => name === value.sticker);
    case 'word':
      return Number.isFinite(value.size) && isPoint(value.at) && typeof value.word === 'string';
    default:
      return false;
  }
}

const oneOf = (colors: readonly { value: string }[], value: unknown, fallback: string) =>
  colors.find((color) => color.value === value)?.value ?? fallback;

function readPicks(saved: unknown): FigurePicks {
  const initial = EMPTY_DESIGN.picks;
  if (!isRecord(saved)) return initial;
  const parts = isRecord(saved.parts) ? saved.parts : {};
  const colors = isRecord(saved.colors) ? saved.colors : {};
  // 목록에서 내린 부품은 저장된 피겨에서도 사라진다
  const readPart = (slot: PartSlot) => {
    const id = parts[slot];
    return typeof id === 'string' ? (findPart(id)?.id ?? null) : null;
  };

  return {
    skin: oneOf(SKIN_COLORS, saved.skin, initial.skin),
    face: FACES.find((face) => face === saved.face) ?? initial.face,
    parts: Object.fromEntries(PART_SLOTS.map((slot) => [slot, readPart(slot)])) as FigurePicks['parts'],
    colors: Object.fromEntries(
      PART_KINDS.map((kind) => [kind, oneOf(FIGURE_COLORS, colors[kind], initial.colors[kind])]),
    ) as FigurePicks['colors'],
  };
}

/** 저장된 글자는 사람이 고쳤을 수도 있다. 읽을 수 있는 것만 되살린다 */
export function readDesign(text: string | null): FigureDesign {
  if (!text) return EMPTY_DESIGN;
  let saved: unknown;
  try {
    saved = JSON.parse(text);
  } catch {
    // 깨진 저장은 되살릴 수 없다. 새로 시작한다
    return EMPTY_DESIGN;
  }
  if (!isRecord(saved)) return EMPTY_DESIGN;
  const { rolled } = saved;

  return {
    operations: Array.isArray(saved.operations) ? saved.operations.filter(isOperation).slice(0, OPERATION_LIMIT) : [],
    picks: readPicks(saved.picks),
    rolled:
      isRecord(rolled) && typeof rolled.theme === 'string' && typeof rolled.replaced === 'string'
        ? { theme: rolled.theme, replaced: rolled.replaced }
        : null,
  };
}
