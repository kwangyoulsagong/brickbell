import type { Shape } from '@/shared/lib';

/** LDraw 의 스터드와 같은 크기다. 1 이 8mm */
const RADIUS = 0.3;
const HOLE = 0.2;
const HEIGHT = 0.2;
const SIDES = 16;

type Vector = readonly [number, number, number];

export interface StudShape {
  mesh: Shape;
  edges: Float32Array<ArrayBuffer>;
}

/** 부품마다 있는 스터드는 한 벌만 만들어 나눠 쓴다. 로고는 넣지 않는다 — legal.md §3 */
export function createStud(isHollow: boolean): StudShape {
  const vertices: number[] = [];
  const edges: number[] = [];
  const point = (radius: number, side: number, y: number): Vector => {
    const turn = (side / SIDES) * Math.PI * 2;
    return [radius * Math.cos(turn), y, radius * Math.sin(turn)];
  };
  const outward = (side: number, sign: 1 | -1): Vector => {
    const [x, , z] = point(sign, side, 0);
    return [x, 0, z];
  };
  const add = (at: Vector, normal: Vector) => vertices.push(...at, ...normal);
  const up: Vector = [0, 1, 0];

  const wall = (radius: number, side: number, sign: 1 | -1) => {
    const [a, b] = [side, side + 1];
    add(point(radius, a, 0), outward(a, sign));
    add(point(radius, a, HEIGHT), outward(a, sign));
    add(point(radius, b, HEIGHT), outward(b, sign));
    add(point(radius, a, 0), outward(a, sign));
    add(point(radius, b, HEIGHT), outward(b, sign));
    add(point(radius, b, 0), outward(b, sign));
    edges.push(...point(radius, a, HEIGHT), ...point(radius, b, HEIGHT));
  };

  for (let side = 0; side < SIDES; side++) {
    wall(RADIUS, side, 1);
    edges.push(...point(RADIUS, side, 0), ...point(RADIUS, side + 1, 0));
    if (isHollow) wall(HOLE, side, -1);
    const inner = isHollow ? HOLE : 0;
    add(point(inner, side, HEIGHT), up);
    add(point(RADIUS, side + 1, HEIGHT), up);
    add(point(RADIUS, side, HEIGHT), up);
    if (!isHollow) continue;
    add(point(inner, side, HEIGHT), up);
    add(point(inner, side + 1, HEIGHT), up);
    add(point(RADIUS, side + 1, HEIGHT), up);
  }
  return { mesh: new Float32Array(vertices), edges: new Float32Array(edges) };
}
