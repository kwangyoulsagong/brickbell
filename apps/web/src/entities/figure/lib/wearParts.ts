import type { FigurePicks } from '../model/design';
import { findPart } from '../model/parts';
import { FIGURE_SHAPE } from '../model/shapeSetting';
import { PART_SLOTS, type BodyRole, type PartSlot } from '../model/types';
import { dollShape } from './dollShape';
import type { Piece } from './figureShape';
import { FLOATS_PER_VERTEX, type Vector } from './geometry';
import { minifigureShape } from './minifigureShape';

const figureShape = FIGURE_SHAPE === 'doll' ? dollShape : minifigureShape;

export type LoadedParts = Partial<Record<PartSlot, { id: string; pieces: readonly Piece[] }>>;

/** 하나를 못 받아도 나머지는 입힌다 */
export async function loadParts(parts: FigurePicks['parts']): Promise<{ loaded: LoadedParts; failed: PartSlot[] }> {
  const loaded: LoadedParts = {};
  const failed: PartSlot[] = [];
  await Promise.all(
    PART_SLOTS.map(async (slot) => {
      const id = parts[slot];
      if (!id) return;
      try {
        loaded[slot] = { id, pieces: await figureShape.loadPart(id) };
      } catch {
        // 부르는 쪽이 전에 고른 것으로 되돌리고 사람에게 알린다
        failed.push(slot);
      }
    }),
  );
  return { loaded, failed };
}

const add = (a: Vector, b: Vector): Vector => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

/** 머리 한가운데에 얹히는 높이. 맨머리면 원점 위의 스터드, 모자를 썼으면 모자 꼭대기다 */
const STUD_TOP = 0.2;
const TOP_RADIUS = 0.22;

function topOfHead({ head }: LoadedParts): number {
  let top = STUD_TOP;
  for (const { shape } of head?.pieces ?? []) {
    for (let start = 0; start < shape.length; start += FLOATS_PER_VERTEX) {
      if (Math.hypot(shape[start] ?? 0, shape[start + 2] ?? 0) < TOP_RADIUS) top = Math.max(top, shape[start + 1] ?? 0);
    }
  }
  return top;
}

/** 가장 낮은 곳의 높이. 짧은 다리면 몸을 내리고 긴 다리면 올린다 */
function lowestPoint(pieces: readonly Piece[]): number {
  let lowest = 0;
  let isFirst = true;
  for (const { shape, at, scale } of pieces) {
    for (let start = 1; start < shape.length; start += FLOATS_PER_VERTEX) {
      const height = (shape[start] ?? 0) * scale[1] + at[1];
      if (isFirst || height < lowest) lowest = height;
      isFirst = false;
    }
  }
  return lowest;
}

/** 팔까지 잰 몸의 반폭 */
const BODY_HALF_WIDTH = 1.5;

/** 옆에 둔 것과 피겨의 한가운데. 여기를 축으로 돌려야 피겨가 작아지지 않는다 */
function middleWith(beside: readonly Piece[]): number {
  let [left, right] = [-BODY_HALF_WIDTH, BODY_HALF_WIDTH];
  for (const { shape, at, scale } of beside) {
    for (let start = 0; start < shape.length; start += FLOATS_PER_VERTEX) {
      const x = (shape[start] ?? 0) * scale[0] + at[0];
      left = Math.min(left, x);
      right = Math.max(right, x);
    }
  }
  return (left + right) / 2;
}

/** 몸에 부품을 입힌 전체 모습 */
export function dressFigure(picks: FigurePicks, loaded: LoadedParts): Piece[] {
  const covered = new Set<BodyRole>();
  const worn = new Map<PartSlot, Piece[]>();

  for (const slot of PART_SLOTS) {
    const part = loaded[slot];
    const listed = findPart(part?.id ?? null);
    if (!part || !listed) continue;
    listed.covers?.forEach((role) => covered.add(role));
    const anchor = figureShape.anchors[slot];
    const lift: Vector = [0, listed.rests ? topOfHead(loaded) : 0, 0];
    worn.set(
      slot,
      part.pieces.map((piece) => ({
        ...piece,
        surface: listed.isClear ? 'clear' : piece.surface,
        color: picks.colors[listed.kind],
        at: add(add(piece.at, anchor.at), lift),
        scale: [piece.scale[0] * anchor.scale[0], piece.scale[1] * anchor.scale[1], piece.scale[2] * anchor.scale[2]],
        turn: add(piece.turn, anchor.turn),
      })),
    );
  }

  const body = figureShape.body(picks).filter(({ role }) => !role || !covered.has(role));
  const standsOn = [...(covered.has('legLeft') ? (worn.get('legs') ?? []) : []), ...(worn.get('feet') ?? [])];
  const rise = -lowestPoint(standsOn);
  const beside = worn.get('beside') ?? [];
  const shift = -middleWith(beside);
  const move =
    (y: number) =>
    (piece: Piece): Piece => ({ ...piece, at: add(piece.at, [shift, y, 0]) });
  const raise = (piece: Piece) => move(piece.surface === 'shadow' ? 0 : rise)(piece);

  const onBody = [...worn].flatMap(([slot, pieces]) => (slot === 'beside' ? [] : pieces)).map(raise);
  // 비치는 것은 맨 나중에 그려야 속이 보인다
  const isClear = ({ surface }: Piece) => surface === 'clear';
  return [
    ...body.map(raise),
    ...beside.map(move(0)),
    ...onBody.filter((piece) => !isClear(piece)),
    ...onBody.filter(isClear),
  ];
}

/** 절반 넘게 등 뒤에 있으면 앞에서는 보이지 않는다 */
const BEHIND_BACK = -0.3;

export function isOnBack(pieces: readonly Piece[]): boolean {
  let [sum, count] = [0, 0];
  for (const { shape, at, scale } of pieces) {
    for (let start = 2; start < shape.length; start += FLOATS_PER_VERTEX) {
      sum += (shape[start] ?? 0) * scale[2] + at[2];
      count += 1;
    }
  }
  return count > 0 && sum / count < BEHIND_BACK;
}
