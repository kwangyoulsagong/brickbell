import { partMeshUrl } from '../model/parts';
import { piece, type BodyPiece, type FigureShape } from './figureShape';
import { claw, disc, lathe, prism, roundedBall, tube, type Vector } from './geometry';
import { loadPartMesh } from './partMesh';

/*
 * 실제 미니피겨의 모양은 이 파일에만 있다. 로고는 넣지 않는다 — legal.md §1 · §3
 * 크기는 LDraw 의 몸통(973), 머리(3626), 다리(3815 · 3816)와 맞춰야 부품이 뜨지 않는다.
 */
const WHITE = '#ffffff';
const SIDEWAYS: Vector = [0, -Math.PI / 2, 0];
const HAND: Vector = [1.28, 2.45, 0.85];
const HAND_TILT = 0.4;
const HEAD_TOP = 4.98;
const TORSO_TOP = 3.8;
const TORSO_BOTTOM = 2.2;
/** 우리 다리는 실물보다 한 뼘 길다. LDraw 의 다리와 치마를 그만큼 늘린다 */
const LEG_STRETCH: Vector = [1, 1.1, 1];
/** 꼬리의 받침은 몸통과 두께가 같아서 앞면이 겹쳐 어른거린다. 조금 얇게 해서 숨긴다 */
const WAIST_STRETCH: Vector = [1, 1.1, 0.985];
const anchor = (at: Vector, scale: Vector = [1, 1, 1]) => ({ at, scale, turn: [0, 0, 0] as const });

type Profile = (readonly [number, number])[];
const arc = (centerY: number, radius: number, from: number, to: number, count: number): Profile =>
  Array.from({ length: count + 1 }, (_, index) => {
    const angle = from + ((to - from) * index) / count;
    return [radius * Math.cos(angle), centerY + radius * Math.sin(angle)];
  });
const box = (left: number, bottom: number, right: number, top: number): Profile => [
  [left, bottom],
  [right, bottom],
  [right, top],
  [left, top],
];
const arm = (side: 1 | -1) =>
  tube(
    [
      [side * 0.74, 3.5, 0],
      [side * 1.0, 3.44, 0],
      [side * 1.17, 3.12, 0.02],
      [side * 1.24, 2.82, 0.16],
      [side * 1.27, 2.62, 0.42],
    ],
    (progress) => 0.285 - 0.065 * progress,
  );

const SHAPES = {
  torso: prism(
    [
      [-1, -1],
      [1, -1],
      [0.758, 1],
      [-0.758, 1],
    ],
    0.5,
    0.05,
  ),
  leg: prism([[-0.46, 0.04], [0.4, 0.04], ...arc(1.56, 0.46, -0.15, 3.29, 16)], 0.465, 0.045),
  foot: prism(box(-0.46, 0, 0.58, 0.42), 0.465, 0.05),
  hip: prism(box(-1, 0, 1, 0.2), 0.5, 0.04),
  hipMiddle: prism(arc(0, 0.44, 0, 6, 20), 0.09, 0.02),
  neck: lathe([
    [0.31, 0],
    [0.31, 0.16],
  ]),
  head: lathe([
    [0, -1],
    [0.46, -1],
    [0.5, -0.985],
    [0.52, -0.95],
    [0.52, -0.86],
    [0.8, -0.8],
    [0.93, -0.69],
    [0.985, -0.54],
    [1, -0.36],
    [1, 0.42],
    [0.985, 0.58],
    [0.93, 0.73],
    [0.8, 0.84],
    [0.62, 0.89],
    [0.47, 0.9],
    [0.47, 1.16],
    [0.45, 1.2],
    [0, 1.2],
  ]),
  rightArm: arm(1),
  leftArm: arm(-1),
  wrist: lathe(
    [
      [0, -1],
      [1, -1],
      [1, 1],
      [0, 1],
    ],
    20,
  ),
  claw: claw(),
  ball: roundedBall(1, 1),
  shadow: disc(),
};

function armPieces(side: 1 | -1, skin: string): BodyPiece[] {
  // 보는 사람의 오른쪽이 피겨의 왼쪽이다. 물건은 왼손에 든다
  const [arm, hand] = side > 0 ? (['armLeft', 'handLeft'] as const) : (['armRight', 'handRight'] as const);
  const sleeve = [
    piece(SHAPES.ball, WHITE, [side * 0.8, 3.5, 0], { scale: [0.285, 0.285, 0.285] }),
    piece(side > 0 ? SHAPES.rightArm : SHAPES.leftArm, WHITE, [0, 0, 0]),
    piece(SHAPES.ball, WHITE, [side * 1.27, 2.62, 0.42], { scale: [0.22, 0.22, 0.2] }),
  ];
  const grip = [
    piece(SHAPES.wrist, skin, [side * 1.275, 2.55, 0.58], { scale: [0.12, 0.17, 0.12], turn: [1.17, 0, 0] }),
    piece(SHAPES.claw, skin, [side * HAND[0], HAND[1], HAND[2]], { turn: [HAND_TILT, 0, 0] }),
  ];
  return [...sleeve.map((one) => ({ ...one, role: arm })), ...grip.map((one) => ({ ...one, role: hand }))];
}

function legPieces(side: 1 | -1, color: string): BodyPiece[] {
  const role = side > 0 ? 'legLeft' : 'legRight';
  return [SHAPES.leg, SHAPES.foot].map((shape) => ({
    ...piece(shape, color, [side * 0.52, 0, 0], { turn: SIDEWAYS }),
    role,
  }));
}

export const minifigureShape: FigureShape = {
  body: ({ skin, colors: { legs } }) => [
    piece(SHAPES.shadow, '#000000', [0, 0.005, 0], { scale: [1.9, 1, 1.25], surface: 'shadow' }),
    ...([1, -1] as const).flatMap((side) => [...legPieces(side, legs), ...armPieces(side, skin)]),
    { ...piece(SHAPES.hip, legs, [0, 2, 0]), role: 'hip' },
    { ...piece(SHAPES.hipMiddle, legs, [0, 1.6, 0], { turn: SIDEWAYS }), role: 'hip' },
    piece(SHAPES.torso, WHITE, [0, 3, 0], { scale: [1, 0.8, 1], surface: 'torso' }),
    piece(SHAPES.neck, skin, [0, 3.78, 0]),
    { ...piece(SHAPES.head, skin, [0, 4.42, 0], { scale: [0.645, 0.62, 0.645], surface: 'face' }), role: 'head' },
  ],
  anchors: {
    head: anchor([0, HEAD_TOP, 0]),
    extra: anchor([0, HEAD_TOP, 0]),
    skull: anchor([0, HEAD_TOP, 0]),
    neck: anchor([0, TORSO_TOP, 0]),
    arms: anchor([0, TORSO_TOP, 0]),
    hips: anchor([0, TORSO_BOTTOM, 0], WAIST_STRETCH),
    legs: anchor([0, TORSO_BOTTOM, 0], LEG_STRETCH),
    feet: anchor([0, 0, 0]),
    hand: { ...anchor(HAND), turn: [HAND_TILT, 0, 0] },
    beside: anchor([0, 0, 0]),
  },
  loadPart: async (id) => [piece(await loadPartMesh(partMeshUrl(id)), WHITE, [0, 0, 0], { surface: 'thin' })],
};
