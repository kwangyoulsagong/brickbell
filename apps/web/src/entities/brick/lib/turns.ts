/** 화면 축의 여섯 방향. +x −x +y −y +z −z 순서다. scripts/brick-parts/facing 과 짝이다 */
export const FACING_VECTORS: readonly Steps[] = [
  [1, 0, 0],
  [-1, 0, 0],
  [0, 1, 0],
  [0, -1, 0],
  [0, 0, 1],
  [0, 0, -1],
];
export const FACING_UP = 2;
export const FACING_DOWN = 3;

/** 0.1LDU 를 1로 센 자리. 정수라서 여러 번 쌓아도 어긋나지 않는다. 80 이 3.2mm, 200 이 8mm 다 */
export type Steps = readonly [x: number, y: number, z: number];
/** 행부터 적은 3×3 행렬. 값은 −1, 0, 1 뿐이다 */
type Matrix = readonly [...Steps, ...Steps, ...Steps];

export const oppositeFacing = (facing: number) => facing ^ 1;

const applyMatrix = ([a, b, c, d, e, f, g, h, i]: Matrix, [x, y, z]: Steps): Steps => [
  a * x + b * y + c * z,
  d * x + e * y + f * z,
  g * x + h * y + i * z,
];

const determinant = ([a, b, c, d, e, f, g, h, i]: Matrix) =>
  a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g);

/** 첫 줄과 둘째 줄을 고르면 셋째 줄은 하나로 정해진다. 거울에 비춘 것은 실물로 만들 수 없어서 뺀다 */
function allTurns(): Matrix[] {
  const turns: Matrix[] = [];
  for (const first of FACING_VECTORS) {
    for (const second of FACING_VECTORS) {
      for (const third of FACING_VECTORS) {
        const matrix: Matrix = [...first, ...second, ...third];
        if (determinant(matrix) === 1) turns.push(matrix);
      }
    }
  }
  return turns;
}

/** 90도씩 돌린 스물네 가지. 저장할 때 이 순서의 번호를 쓰므로 순서를 바꾸지 않는다. 0 번은 돌리지 않은 것이다 */
export const TURNS: readonly Matrix[] = allTurns();
const IDENTITY: Matrix = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const matrixOf = (turn: number) => TURNS[turn] ?? IDENTITY;

export const turnSteps = (turn: number, steps: Steps): Steps => applyMatrix(matrixOf(turn), steps);

const facingOf = (vector: Steps) =>
  FACING_VECTORS.findIndex((facing) => facing.every((value, axis) => value === vector[axis]));

const TURNED_FACINGS = TURNS.map((matrix) => FACING_VECTORS.map((vector) => facingOf(applyMatrix(matrix, vector))));
export const turnFacing = (turn: number, facing: number) => TURNED_FACINGS[turn]?.[facing] ?? facing;

function findComposed(after: number, before: number): number {
  const key = [0, 2, 4].map((facing) => turnFacing(after, turnFacing(before, facing))).join();
  return TURNS.findIndex((_, turn) => [0, 2, 4].map((facing) => turnFacing(turn, facing)).join() === key);
}
/** 덩어리를 그릴 때마다 수만 번 부르므로 미리 표로 만든다 */
const COMPOSED = TURNS.map((_, after) => TURNS.map((__, before) => findComposed(after, before)));

/** before 로 돌린 다음 after 로 돌린 것. 덩어리 안의 브릭이 장면에서 보는 방향이다 */
export const composeTurns = (after: number, before: number): number => COMPOSED[after]?.[before] ?? before;

/** 그 방향을 축으로 시계 반대로 90도 돌린다 */
const QUARTERS = FACING_VECTORS.map((vector, facing) => {
  const side = facing < 2 ? 2 : 0;
  const [ax, ay, az] = vector;
  const [bx, by, bz] = FACING_VECTORS[side] ?? [0, 0, 0];
  const next = facingOf([ay * bz - az * by, az * bx - ax * bz, ax * by - ay * bx]);
  return TURNS.findIndex((_, turn) => turnFacing(turn, facing) === facing && turnFacing(turn, side) === next);
});
export const spinAround = (turn: number, facing: number) => composeTurns(QUARTERS[facing] ?? 0, turn);

/** 부품의 한쪽이 원하는 쪽을 보게 하는 네 가지 중 하나 */
export function turnToward(from: number, to: number, spin: number): number {
  let turn = TURNS.findIndex((_, index) => turnFacing(index, from) === to);
  for (let count = 0; count < spin % 4; count++) turn = spinAround(turn, to);
  return turn;
}
