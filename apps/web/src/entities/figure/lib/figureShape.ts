import type { FigurePicks } from '../model/design';
import type { BodyRole, PartSlot } from '../model/types';
import type { Shape, Vector } from './geometry';

/** 같은 모양을 자리, 크기, 각도, 색만 바꿔 여러 번 쓴다 */
export interface Piece {
  shape: Shape;
  color: string;
  at: Vector;
  scale: Vector;
  turn: Vector;
  /** torso 는 앞면에 도안을, face 는 얼굴을 입힌다. thin 은 천처럼 안팎이 모두 보이고, clear 는 속이 비친다 */
  surface: 'plain' | 'torso' | 'face' | 'shadow' | 'thin' | 'clear';
}

/** 몸의 한 조각. 부품이 가리면 빠진다 */
export interface BodyPiece extends Piece {
  role?: BodyRole;
}

/** 그리는 쪽이 모양에 대해 아는 전부다. 모양을 바꿔도 그리기, 고르기, 카드는 그대로다 */
export interface FigureShape {
  body: (picks: FigurePicks) => BodyPiece[];
  /** 부품 원점이 놓이는 자리 */
  anchors: Record<PartSlot, Pick<Piece, 'at' | 'turn' | 'scale'>>;
  loadPart: (id: string) => Promise<readonly Piece[]>;
}

export function piece(shape: Shape, color: string, at: Vector, rest: Partial<Piece> = {}): Piece {
  return { shape, color, at, scale: [1, 1, 1], turn: [0, 0, 0], surface: 'plain', ...rest };
}
