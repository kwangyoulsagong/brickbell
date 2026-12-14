import type { StickerName } from './stickers';

/** 상체 도안의 좌표. 가로 840, 세로 682 다 */
export type PadPoint = readonly [x: number, y: number];

export interface StrokeOperation {
  type: 'stroke';
  color: string;
  width: number;
  isMirrored: boolean;
  points: PadPoint[];
}

export interface StickerOperation {
  type: 'sticker';
  color: string;
  size: number;
  isMirrored: boolean;
  sticker: StickerName;
  at: PadPoint;
}

export interface WordOperation {
  type: 'word';
  color: string;
  size: number;
  word: string;
  at: PadPoint;
}

export type FigureOperation = StrokeOperation | StickerOperation | WordOperation;

export const PART_KINDS = [
  'hair',
  'headwear',
  'extra',
  'skull',
  'neckwear',
  'arms',
  'hips',
  'legs',
  'feet',
  'handheld',
  'beside',
] as const;
export type PartKind = (typeof PART_KINDS)[number];

export const HANDHELD_GROUPS = ['tool', 'food', 'play', 'blade', 'effect'] as const;
export type HandheldGroup = (typeof HANDHELD_GROUPS)[number];

/** 부품을 끼우는 자리. 머리카락과 모자는 같은 자리를 쓴다 */
export const PART_SLOTS = ['head', 'extra', 'skull', 'neck', 'arms', 'hips', 'legs', 'feet', 'hand', 'beside'] as const;
export type PartSlot = (typeof PART_SLOTS)[number];

export const SLOT_OF_KIND = {
  hair: 'head',
  headwear: 'head',
  extra: 'extra',
  skull: 'skull',
  neckwear: 'neck',
  arms: 'arms',
  hips: 'hips',
  legs: 'legs',
  feet: 'feet',
  handheld: 'hand',
  beside: 'beside',
} as const satisfies Record<PartKind, PartSlot>;

/** 부품이 가릴 수 있는 몸. 왼쪽과 오른쪽은 피겨가 보는 방향이다 */
export const BODY_ROLES = [
  'head',
  'armLeft',
  'armRight',
  'handLeft',
  'handRight',
  'hip',
  'legLeft',
  'legRight',
] as const;
export type BodyRole = (typeof BODY_ROLES)[number];

export interface FigurePart {
  id: string;
  name: string;
  kind: PartKind;
  group?: HandheldGroup;
  /** 어항 헬멧처럼 속이 비친다 */
  isClear?: boolean;
  /** 머리 위나 모자 꼭대기에 얹는다 */
  rests?: boolean;
  covers?: readonly BodyRole[];
  /** 우리가 그린 기본 모양은 작은 그림이 없어서 이름을 보여 준다 */
  thumbnail: string | null;
}
