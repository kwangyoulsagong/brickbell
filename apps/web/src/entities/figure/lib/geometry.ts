/** 1 은 8mm 다. 위가 +y, 보는 사람 쪽이 +z */
export type Vector = readonly [x: number, y: number, z: number];
type ProfilePoint = readonly [a: number, b: number];

/** 점마다 위치 셋과 방향 셋. 점 세 개가 면 하나다 */
export type Shape = Float32Array<ArrayBuffer>;
export const FLOATS_PER_VERTEX = 6;

const FULL_TURN = Math.PI * 2;

export function normalize([x, y, z]: Vector): Vector {
  const length = Math.hypot(x, y, z) || 1;
  return [x / length, y / length, z / length];
}

const normalize2 = ([a, b]: ProfilePoint): ProfilePoint => {
  const length = Math.hypot(a, b) || 1;
  return [a / length, b / length];
};

/** x, y, z 순서로 돌리는 행렬. 열부터 적는다 */
export function rotation([x, y, z]: Vector): number[] {
  const [a, b, c, d, e, f] = [Math.cos(x), Math.sin(x), Math.cos(y), Math.sin(y), Math.cos(z), Math.sin(z)];
  return [c * e, c * f, -d, b * d * e - a * f, b * d * f + a * e, b * c, a * d * e + b * f, a * d * f - b * e, a * c];
}

type SurfaceVertex = readonly [position: Vector, normal: Vector];

/** 가로세로로 나눈 면을 감싼다 */
function wrap(rows: number, columns: number, at: (row: number, column: number) => SurfaceVertex): Shape {
  const vertices: number[] = [];
  const add = (row: number, column: number) => at(row / rows, column / columns).forEach((v) => vertices.push(...v));
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      add(row, column);
      add(row, column + 1);
      add(row + 1, column);
      add(row, column + 1);
      add(row + 1, column + 1);
      add(row + 1, column);
    }
  }
  return new Float32Array(vertices);
}

const signedPower = (value: number, power: number) => Math.sign(value) * Math.abs(value) ** power;

/** roundness 가 1 이면 공, 0 에 가까우면 모난 상자나 통이다 */
export function roundedBall(upDown: number, around: number, rows = 14, columns = 24): Shape {
  return wrap(rows, columns, (row, column) => {
    const tilt = (row - 0.5) * Math.PI;
    const turn = (column * 2 - 1) * Math.PI;
    const point = (a: number, b: number): Vector => [
      signedPower(Math.cos(tilt), a) * signedPower(Math.sin(turn), b),
      signedPower(Math.sin(tilt), a),
      signedPower(Math.cos(tilt), a) * signedPower(Math.cos(turn), b),
    ];
    return [point(upDown, around), normalize(point(2 - upDown, 2 - around))];
  });
}

export function ring(thickness: number): Shape {
  return wrap(24, 10, (row, column) => {
    const [turn, tube] = [row * FULL_TURN, column * FULL_TURN];
    const reach = 1 + thickness * Math.cos(tube);
    return [
      [Math.cos(turn) * reach, Math.sin(turn) * reach, thickness * Math.sin(tube)],
      [Math.cos(turn) * Math.cos(tube), Math.sin(turn) * Math.cos(tube), Math.sin(tube)],
    ];
  });
}

export function disc(): Shape {
  return wrap(4, 32, (row, column) => [
    [row * Math.cos(column * FULL_TURN), 0, row * Math.sin(column * FULL_TURN)],
    [0, 1, 0],
  ]);
}

/** 볼록한 옆모습을 앞뒤로 밀어 낸다. 모서리는 bevel 만큼 깎는다 */
export function prism(outline: readonly ProfilePoint[], depth: number, bevel: number): Shape {
  const vertices: number[] = [];
  const count = outline.length;
  const corner = (index: number): ProfilePoint => outline[(index + count) % count] ?? [0, 0];
  const edgeNormal = (index: number): ProfilePoint => {
    const [a, b] = [corner(index), corner(index + 1)];
    return normalize2([b[1] - a[1], a[0] - b[0]]);
  };
  const center: ProfilePoint = [
    outline.reduce((sum, [a]) => sum + a, 0) / count,
    outline.reduce((sum, [, b]) => sum + b, 0) / count,
  ];
  const inner = outline.map((point, index): ProfilePoint => {
    const [before, after] = [edgeNormal(index - 1), edgeNormal(index)];
    const middle = normalize2([before[0] + after[0], before[1] + after[1]]);
    const reach = bevel / Math.max(0.35, middle[0] * before[0] + middle[1] * before[1]);
    return [point[0] - middle[0] * reach, point[1] - middle[1] * reach];
  });
  const add = ([a, b]: ProfilePoint, z: number, normal: Vector) => vertices.push(a, b, z, ...normal);

  for (let index = 0; index < count; index++) {
    const [a, b] = [corner(index), corner(index + 1)];
    const [innerA, innerB] = [inner[index] ?? a, inner[(index + 1) % count] ?? b];
    const side: Vector = [...edgeNormal(index), 0];
    const edge = depth - bevel;

    for (const direction of [1, -1]) {
      const face: Vector = [0, 0, direction];
      add(center, direction * depth, face);
      add(innerA, direction * depth, face);
      add(innerB, direction * depth, face);
      add(a, direction * edge, side);
      add(b, direction * edge, side);
      add(innerA, direction * depth, face);
      add(b, direction * edge, side);
      add(innerB, direction * depth, face);
      add(innerA, direction * depth, face);
    }
    add(a, -edge, side);
    add(b, -edge, side);
    add(a, edge, side);
    add(b, -edge, side);
    add(b, edge, side);
    add(a, edge, side);
  }
  return new Float32Array(vertices);
}

/** 옆선을 한 바퀴 돌린다. 옆선은 [반지름, 높이] 이고 아래에서 위로 적는다 */
export function lathe(profile: readonly ProfilePoint[], columns = 32): Shape {
  const vertices: number[] = [];
  const normals = profile.slice(1).map((point, index): ProfilePoint => {
    const before = profile[index] ?? point;
    return normalize2([point[1] - before[1], before[0] - point[0]]);
  });
  // 완만하게 이어지는 곳만 부드럽게 잇고, 꺾인 곳은 모서리로 남긴다
  const blend = (own: ProfilePoint, neighbor?: ProfilePoint): ProfilePoint =>
    neighbor && own[0] * neighbor[0] + own[1] * neighbor[1] > 0.75
      ? normalize2([own[0] + neighbor[0], own[1] + neighbor[1]])
      : own;
  const add = ([radius, height]: ProfilePoint, [out, up]: ProfilePoint, turn: number) =>
    vertices.push(
      radius * Math.sin(turn),
      height,
      radius * Math.cos(turn),
      out * Math.sin(turn),
      up,
      out * Math.cos(turn),
    );

  normals.forEach((normal, index) => {
    const [low, high] = [profile[index], profile[index + 1]];
    if (!low || !high) return;
    const [lowNormal, highNormal] = [blend(normal, normals[index - 1]), blend(normal, normals[index + 1])];
    for (let column = 0; column < columns; column++) {
      const [from, to] = [(column / columns) * FULL_TURN, ((column + 1) / columns) * FULL_TURN];
      add(low, lowNormal, from);
      add(low, lowNormal, to);
      add(high, highNormal, from);
      add(low, lowNormal, to);
      add(high, highNormal, to);
      add(high, highNormal, from);
    }
  });
  return new Float32Array(vertices);
}

/** 점 네 개를 지나는 부드러운 곡선(Catmull-Rom) 위의 한 점 */
function curvePoint(path: readonly Vector[], progress: number): Vector {
  const place = progress * (path.length - 1);
  const index = Math.min(path.length - 2, Math.floor(place));
  const t = place - index;
  const near = (offset: number): Vector => path[Math.max(0, Math.min(path.length - 1, index + offset))] ?? [0, 0, 0];
  const mix = (axis: 0 | 1 | 2) => {
    const [a, b, c, d] = [near(-1)[axis], near(0)[axis], near(1)[axis], near(2)[axis]];
    return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3);
  };
  return [mix(0), mix(1), mix(2)];
}

/** 길을 따라 관을 만든다 */
export function tube(path: readonly Vector[], radiusAt: (progress: number) => number): Shape {
  const STEP = 0.01;
  return wrap(16, 14, (row, column) => {
    const center = curvePoint(path, row);
    const [before, after] = [curvePoint(path, Math.max(0, row - STEP)), curvePoint(path, Math.min(1, row + STEP))];
    const forward = normalize([after[0] - before[0], after[1] - before[1], after[2] - before[2]]);
    const side = normalize([forward[2], 0, -forward[0]]);
    const up: Vector = [
      forward[1] * side[2] - forward[2] * side[1],
      forward[2] * side[0] - forward[0] * side[2],
      forward[0] * side[1] - forward[1] * side[0],
    ];
    const [cosine, sine] = [Math.cos(column * FULL_TURN), Math.sin(column * FULL_TURN)];
    const normal: Vector = [
      side[0] * cosine + up[0] * sine,
      side[1] * cosine + up[1] * sine,
      side[2] * cosine + up[2] * sine,
    ];
    const radius = radiusAt(row);
    return [[center[0] + normal[0] * radius, center[1] + normal[1] * radius, center[2] + normal[2] * radius], normal];
  });
}

/** 앞이 열린 집게 손 */
export function claw(): Shape {
  const [OUTER, INNER, HALF_HEIGHT, OPENING, COLUMNS] = [0.25, 0.165, 0.2, 0.82, 24];
  const vertices: number[] = [];
  const add = (radius: number, turn: number, y: number, normal: Vector) =>
    vertices.push(radius * Math.sin(turn), y, radius * Math.cos(turn), ...normal);
  const quad = (corners: readonly (readonly [radius: number, turn: number, y: number, normal: Vector])[]) =>
    [0, 1, 2, 0, 2, 3].forEach((index) => {
      const corner = corners[index];
      if (corner) add(...corner);
    });
  const angle = (column: number) => OPENING + ((FULL_TURN - OPENING * 2) * column) / COLUMNS;

  for (let column = 0; column < COLUMNS; column++) {
    const [from, to] = [angle(column), angle(column + 1)];
    for (const [radius, facing] of [
      [OUTER, 1],
      [INNER, -1],
    ] as const) {
      const out = (turn: number): Vector => [facing * Math.sin(turn), 0, facing * Math.cos(turn)];
      quad([
        [radius, from, -HALF_HEIGHT, out(from)],
        [radius, to, -HALF_HEIGHT, out(to)],
        [radius, to, HALF_HEIGHT, out(to)],
        [radius, from, HALF_HEIGHT, out(from)],
      ]);
    }
    for (const facing of [1, -1]) {
      const [y, normal]: [number, Vector] = [facing * HALF_HEIGHT, [0, facing, 0]];
      quad([
        [INNER, from, y, normal],
        [OUTER, from, y, normal],
        [OUTER, to, y, normal],
        [INNER, to, y, normal],
      ]);
    }
  }
  for (const [turn, facing] of [
    [angle(0), -1],
    [angle(COLUMNS), 1],
  ] as const) {
    const normal: Vector = [facing * Math.cos(turn), 0, -facing * Math.sin(turn)];
    quad([
      [INNER, turn, -HALF_HEIGHT, normal],
      [OUTER, turn, -HALF_HEIGHT, normal],
      [OUTER, turn, HALF_HEIGHT, normal],
      [INNER, turn, HALF_HEIGHT, normal],
    ]);
  }
  return new Float32Array(vertices);
}
