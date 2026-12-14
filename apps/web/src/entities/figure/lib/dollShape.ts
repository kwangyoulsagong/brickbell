import { PART_SLOTS } from '../model/types';
import { piece, type FigureShape, type Piece } from './figureShape';
import { disc, lathe, prism, roundedBall, tube, type Vector } from './geometry';

/*
 * 우리가 만든 나무 인형. 미니피겨 모양을 내려야 할 때 이것으로 바꾼다 — legal.md §3
 * 도안을 입히는 몸통만 사다리꼴이다. 손은 집게가 아니라 공이다.
 */
const WHITE = '#ffffff';
/** 부품에서 고른 색을 쓰는 자리. 입힐 때 바뀐다 */
const PICKED = WHITE;
const HAND: Vector = [1.36, 2.3, 0.5];
const ORIGIN = { at: [0, 0, 0], turn: [0, 0, 0], scale: [1, 1, 1] } as const;

const SHAPES = {
  ball: roundedBall(1, 1),
  soft: roundedBall(0.62, 0.8),
  can: roundedBall(0.16, 1),
  torso: prism(
    [
      [-1, -1],
      [1, -1],
      [0.758, 1],
      [-0.758, 1],
    ],
    0.5,
    0.16,
  ),
  cone: lathe([
    [0, 0],
    [1, 0],
    [0.02, 1],
  ]),
  shadow: disc(),
};
const limb = (path: readonly Vector[], radius: number) => tube(path, () => radius);
const ARMS = ([1, -1] as const).map((side) =>
  limb(
    [
      [side * 0.78, 3.45, 0],
      [side * 1.12, 3.1, 0.05],
      [side * 1.32, 2.7, 0.2],
      [side * 1.36, 2.4, 0.4],
    ],
    0.2,
  ),
);
const SCARF_TAIL = limb(
  [
    [0.35, 3.75, 0.5],
    [0.42, 3.4, 0.62],
    [0.4, 3, 0.62],
  ],
  0.14,
);

const ball = (at: Vector, scale: Vector, rest?: Partial<Piece>) => piece(SHAPES.ball, PICKED, at, { scale, ...rest });
const soft = (at: Vector, scale: Vector, rest?: Partial<Piece>) => piece(SHAPES.soft, PICKED, at, { scale, ...rest });
const can = (at: Vector, scale: Vector, rest?: Partial<Piece>) => piece(SHAPES.can, PICKED, at, { scale, ...rest });

const SHORT_HAIR = [ball([0, 4.95, -0.1], [0.82, 0.62, 0.8]), soft([0, 4.65, -0.45], [0.76, 0.6, 0.42])];
const STICK = can([0, 0.5, 0], [0.06, 0.9, 0.06]);

const PARTS: Record<string, readonly Piece[]> = {
  'doll-short': SHORT_HAIR,
  'doll-long': [...SHORT_HAIR, soft([0, 4, -0.62], [0.8, 0.95, 0.28])],
  'doll-bun': [...SHORT_HAIR, ball([0, 5.7, -0.25], [0.34, 0.32, 0.34])],
  'doll-curly': [0, 1, 2, 3, 4, 5, 6].map((index) =>
    ball([Math.cos(index) * 0.5, 5.05 + (index % 2) * 0.18, Math.sin(index) * 0.45 - 0.15], [0.42, 0.42, 0.42]),
  ),
  'doll-cap': [ball([0, 5, -0.05], [0.83, 0.56, 0.82]), soft([0, 4.9, 0.78], [0.56, 0.06, 0.46])],
  'doll-beanie': [
    ball([0, 5.02, 0], [0.84, 0.66, 0.84]),
    can([0, 4.9, 0], [0.88, 0.16, 0.88]),
    ball([0, 5.75, 0], [0.18, 0.18, 0.18]),
  ],
  'doll-cone': [piece(SHAPES.cone, PICKED, [0, 5.05, 0], { scale: [0.62, 1.3, 0.62] })],
  'doll-crown': [
    can([0, 5.12, 0], [0.62, 0.14, 0.62]),
    ...[0, 1, 2, 3, 4].map((index) => {
      const angle = (index / 5) * Math.PI * 2;
      return piece(SHAPES.cone, PICKED, [Math.sin(angle) * 0.5, 5.2, Math.cos(angle) * 0.5], {
        scale: [0.16, 0.4, 0.16],
      });
    }),
  ],
  'doll-cape': [soft([0, 2.75, -0.68], [1.1, 1.15, 0.08], { turn: [0.08, 0, 0] }), can([0, 3.78, 0], [0.6, 0.08, 0.6])],
  'doll-scarf': [can([0, 3.82, 0], [0.64, 0.16, 0.62]), piece(SCARF_TAIL, PICKED, [0, 0, 0])],
  'doll-bag': [soft([0, 2.95, -0.85], [0.66, 0.72, 0.36])],
  'doll-bow': [-1, 1].map((side) =>
    piece(SHAPES.cone, PICKED, [side * 0.36, 3.62, 0.58], {
      scale: [0.2, 0.36, 0.1],
      turn: [0, 0, side * (Math.PI / 2)],
    }),
  ),
  'doll-candy': [STICK, ball([0, 1.55, 0], [0.4, 0.4, 0.14])],
  'doll-book': [soft([0, 0.35, 0.1], [0.46, 0.56, 0.12])],
  'doll-flower': [
    STICK,
    ...[0, 1, 2, 3, 4].map((index) =>
      ball([Math.cos(index * 1.2566) * 0.24, 1.5 + Math.sin(index * 1.2566) * 0.24, 0], [0.17, 0.17, 0.1]),
    ),
  ],
  'doll-flag': [STICK, soft([0.5, 1.1, 0], [0.48, 0.32, 0.04])],
};

export const dollShape: FigureShape = {
  body: ({ skin, colors: { legs } }) => [
    piece(SHAPES.shadow, '#000000', [0, 0.005, 0], { scale: [1.7, 1, 1.2], surface: 'shadow' }),
    ...([1, -1] as const).flatMap((side, index) => [
      piece(SHAPES.can, legs, [side * 0.46, 1.15, 0], { scale: [0.36, 1.05, 0.36] }),
      piece(SHAPES.ball, legs, [side * 0.46, 0.22, 0.16], { scale: [0.38, 0.22, 0.54] }),
      piece(ARMS[index] ?? SHAPES.ball, WHITE, [0, 0, 0]),
      piece(SHAPES.ball, WHITE, [side * 0.78, 3.45, 0], { scale: [0.2, 0.2, 0.2] }),
      piece(SHAPES.ball, skin, [side * HAND[0], HAND[1], HAND[2]], { scale: [0.23, 0.23, 0.23] }),
    ]),
    piece(SHAPES.torso, WHITE, [0, 3, 0], { scale: [1, 0.8, 1], surface: 'torso' }),
    piece(SHAPES.ball, skin, [0, 4.55, 0], { scale: [0.8, 0.8, 0.74], surface: 'face' }),
  ],
  // 기본 모양은 처음부터 제자리에 그려 둔다. 손에 드는 것만 손으로 옮긴다
  anchors: {
    ...(Object.fromEntries(PART_SLOTS.map((slot) => [slot, ORIGIN])) as FigureShape['anchors']),
    hand: { ...ORIGIN, at: HAND },
  },
  loadPart: (id) => Promise.resolve(PARTS[id] ?? []),
};
