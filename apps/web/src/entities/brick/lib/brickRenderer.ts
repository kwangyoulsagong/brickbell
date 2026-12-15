import { createProgram, FLOATS_PER_VERTEX, type Shape } from '@/shared/lib';
import { STEPS_PER_UNIT, type BrickShape } from './brickFile';
import type { Camera } from './orbit';
import { createStud } from './studShape';
import { FACING_UP, FACING_VECTORS, turnFacing, turnSteps, TURNS, turnToward, type Steps } from './turns';

type Rgb = readonly [red: number, green: number, blue: number];

/** 그릴 브릭 하나 */
export interface DrawnBrick {
  shape: BrickShape;
  at: Steps;
  turn: number;
  rgb: Rgb;
  /** 1 이면 속이 보이지 않는다 */
  opacity: number;
  /** 다른 브릭에 덮여 그리지 않는 스터드의 순서 */
  coveredStuds: ReadonlySet<number>;
  /** 진한 윤곽. 고른 브릭, 들고 있는 브릭, 이번 단계에 새로 놓는 브릭에 쓴다 */
  outline?: Rgb;
  /** 스터드와 모서리 선 없이 면만 그린다. 지금 섹션이 아닌 브릭이다. 면이 절반 아래로 준다 */
  isPlain?: boolean;
  /** 면 없이 모서리 선만 제 색으로 그린다. 덩어리 장면의 바닥 격자다 */
  isWire?: boolean;
}

/**
 * back 은 지금 섹션이 아닌 브릭과 바닥 격자, still 은 지금 섹션에 놓인 브릭, live 는 손에 든 것과 방금 놓은 것이다.
 * 브릭을 하나 놓을 때 back 은 다시 올리지 않는다
 */
export type LayerName = 'back' | 'still' | 'live';
export const LAYER_NAMES: readonly LayerName[] = ['back', 'still', 'live'];

const INSTANCE_INPUTS = `
in vec3 offset;
in float turn;
in vec4 color;
uniform mat4 view;
uniform mat3 turns[24];
uniform vec3 shift;`;

const FILL_VERTEX_SHADER = `#version 300 es
in vec3 position, normal;${INSTANCE_INPUTS}
out vec3 facing, world;
out vec4 paint;
void main() {
  mat3 spin = turns[int(turn)];
  world = spin * position + offset + shift;
  facing = spin * normal;
  paint = color;
  gl_Position = view * vec4(world, 1);
}`;

const FILL_FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 facing, world;
in vec4 paint;
uniform vec3 eye, key;
out vec4 result;
void main() {
  vec3 base = pow(paint.rgb * .96 + .012, vec3(2.2));
  vec3 n = normalize(facing), toEye = normalize(eye - world);
  if (dot(n, toEye) < 0.) n = -n;
  float lit = max(dot(n, key), 0.);
  vec3 ambient = mix(vec3(.3, .3, .33), vec3(.5, .52, .55), .5 + .5 * n.y);
  float glance = max(dot(n, normalize(key + toEye)), 0.);
  float shine = pow(glance, 60.) * .18;
  vec3 light = base * (ambient + lit * .68) + shine;
  result = vec4(pow(min(light, vec3(1)), vec3(1. / 2.2)), paint.a);
}`;

const LINE_VERTEX_SHADER = `#version 300 es
in vec3 position;${INSTANCE_INPUTS}
uniform vec2 nudge;
uniform float isOutline;
out vec4 paint;
void main() {
  vec3 world = turns[int(turn)] * position + offset + shift;
  // 밝은 브릭은 어두운 선, 검은 브릭은 밝은 선이라야 보인다
  float bright = dot(color.rgb, vec3(.3, .59, .11));
  vec3 thin = bright < .22 ? color.rgb + .22 : color.rgb * .62;
  paint = vec4(mix(thin, color.rgb, isOutline), color.a);
  gl_Position = view * vec4(world, 1);
  gl_Position.xy += nudge * gl_Position.w;
}`;

const LINE_FRAGMENT_SHADER = `#version 300 es
precision mediump float;
in vec4 paint;
out vec4 result;
void main() { result = paint; }`;

const FLOAT_BYTES = 4;
/** 자리 셋, 방향 하나, 색 넷 */
const FLOATS_PER_INSTANCE = 8;
/** 선은 한 줄 굵기로만 그려진다. 조금씩 밀어 여러 번 그리면 굵어진다 */
const OUTLINE_NUDGES = [
  [0, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0.7, 0.7],
  [-0.7, 0.7],
  [0.7, -0.7],
  [-0.7, -0.7],
] as const;
/** 굵은 윤곽의 반지름. 장면 높이를 1 로 잰 값이다 */
const OUTLINE_RADIUS = 1.6 / 600;

interface Geometry {
  fill: WebGLBuffer;
  lines: WebGLBuffer;
  corners: number;
  lineEnds: number;
}

interface Batch {
  geometry: Geometry;
  instances: WebGLBuffer;
  fillArray: WebGLVertexArrayObject;
  lineArray: WebGLVertexArrayObject;
  count: number;
  kind: BatchKind;
}

type BatchKind = 'solid' | 'clear' | 'plainSolid' | 'plainClear' | 'outline' | 'wire';
type MeshSource = { mesh: Shape; edges: Float32Array<ArrayBuffer> };

const SOLID_STUD = createStud(false);
const HOLLOW_STUD = createStud(true);
const STUD_TURNS = FACING_VECTORS.map((_, facing) => turnToward(FACING_UP, facing, 0));

/** 행렬을 열부터 이어 적는다 */
const TURN_VALUES = new Float32Array(
  TURNS.flatMap((_, turn) => [0, 2, 4].flatMap((facing) => FACING_VECTORS[turnFacing(turn, facing)] ?? [])),
);

/** 같은 모양을 한 번에 그리게 모은다 */
function gather(bricks: readonly DrawnBrick[]): Map<BatchKind, Map<MeshSource, number[]>> {
  const batches = new Map<BatchKind, Map<MeshSource, number[]>>();
  const add = (kind: BatchKind, source: MeshSource, at: Steps, turn: number, color: readonly number[]) => {
    const sources = batches.get(kind) ?? new Map<MeshSource, number[]>();
    batches.set(kind, sources);
    const values = sources.get(source) ?? [];
    sources.set(source, values);
    values.push(at[0] / STEPS_PER_UNIT, at[1] / STEPS_PER_UNIT, at[2] / STEPS_PER_UNIT, turn, ...color);
  };
  for (const { shape, at, turn, rgb, opacity, coveredStuds, outline, isPlain, isWire } of bricks) {
    if (isWire) {
      add('wire', shape, at, turn, [...rgb, opacity]);
      continue;
    }
    const isClear = opacity < 1;
    const kind = isPlain ? (isClear ? 'plainClear' : 'plainSolid') : isClear ? 'clear' : 'solid';
    add(kind, shape, at, turn, [...rgb, opacity]);
    if (outline) add('outline', shape, at, turn, [...outline, 1]);
    if (isPlain) continue;
    shape.studs.forEach((stud, index) => {
      if (!stud.isShared || coveredStuds.has(index)) return;
      const turned = turnSteps(turn, stud.at);
      const place: Steps = [turned[0] + at[0], turned[1] + at[1], turned[2] + at[2]];
      const studTurn = STUD_TURNS[turnFacing(turn, stud.facing)] ?? 0;
      const source = stud.isHollow ? HOLLOW_STUD : SOLID_STUD;
      // 윤곽은 몸에만 그린다. 스터드마다 그리면 바닥판처럼 큰 판이 윤곽 색으로 덮인다
      add(kind, source, place, studTurn, [...rgb, opacity]);
    });
  }
  return batches;
}

export type BrickRenderer = NonNullable<ReturnType<typeof createBrickRenderer>>;

/** 3D 를 쓸 수 없는 기기면 null */
export function createBrickRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  const fillProgram = gl && createProgram(gl, FILL_VERTEX_SHADER, FILL_FRAGMENT_SHADER);
  const lineProgram = gl && createProgram(gl, LINE_VERTEX_SHADER, LINE_FRAGMENT_SHADER);
  if (!gl || !fillProgram || !lineProgram) return null;

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  // 면을 조금 뒤로 밀어야 모서리 선이 면에 묻히지 않는다
  gl.polygonOffset(1, 1);
  for (const program of [fillProgram, lineProgram]) {
    gl.useProgram(program);
    gl.uniformMatrix3fv(gl.getUniformLocation(program, 'turns'), false, TURN_VALUES);
  }

  const geometries = new Map<MeshSource, Geometry>();
  const layers: Record<LayerName, Batch[]> = { back: [], still: [], live: [] };

  const upload = (values: Float32Array<ArrayBuffer>): WebGLBuffer => {
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, values, gl.STATIC_DRAW);
    return buffer;
  };
  const geometryOf = (source: MeshSource): Geometry => {
    const known = geometries.get(source);
    if (known) return known;
    const geometry = {
      fill: upload(source.mesh),
      lines: upload(source.edges),
      corners: source.mesh.length / FLOATS_PER_VERTEX,
      lineEnds: source.edges.length / 3,
    };
    geometries.set(source, geometry);
    return geometry;
  };

  const connect = (
    program: WebGLProgram,
    buffer: WebGLBuffer,
    inputs: readonly (readonly [name: string, size: number])[],
    isPerBrick: boolean,
  ) => {
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    const stride = inputs.reduce((sum, [, size]) => sum + size, 0) * FLOAT_BYTES;
    let start = 0;
    for (const [name, size] of inputs) {
      const location = gl.getAttribLocation(program, name);
      gl.enableVertexAttribArray(location);
      gl.vertexAttribPointer(location, size, gl.FLOAT, false, stride, start);
      gl.vertexAttribDivisor(location, isPerBrick ? 1 : 0);
      start += size * FLOAT_BYTES;
    }
  };
  const arrayFor = (
    program: WebGLProgram,
    shape: WebGLBuffer,
    inputs: readonly (readonly [name: string, size: number])[],
    instances: WebGLBuffer,
  ) => {
    const array = gl.createVertexArray();
    gl.bindVertexArray(array);
    connect(program, shape, inputs, false);
    connect(
      program,
      instances,
      [
        ['offset', 3],
        ['turn', 1],
        ['color', 4],
      ],
      true,
    );
    return array;
  };

  const release = (batches: readonly Batch[]) => {
    for (const { fillArray, lineArray, instances } of batches) {
      gl.deleteVertexArray(fillArray);
      gl.deleteVertexArray(lineArray);
      gl.deleteBuffer(instances);
    }
  };
  /** 더 쓰지 않는 모양의 그래픽 메모리는 바로 놓아준다 */
  const releaseUnusedGeometries = () => {
    const used = new Set(LAYER_NAMES.flatMap((name) => layers[name]).map(({ geometry }) => geometry));
    for (const [source, geometry] of geometries) {
      if (used.has(geometry)) continue;
      gl.deleteBuffer(geometry.fill);
      gl.deleteBuffer(geometry.lines);
      geometries.delete(source);
    }
  };

  const eachBatch = (
    kinds: readonly BatchKind[],
    shift: readonly number[],
    draw: (batch: Batch) => void,
    program: WebGLProgram,
  ) => {
    for (const name of LAYER_NAMES) {
      gl.uniform3fv(gl.getUniformLocation(program, 'shift'), name === 'live' ? shift : [0, 0, 0]);
      for (const batch of layers[name]) if (kinds.includes(batch.kind)) draw(batch);
    }
  };
  const fill = ({ fillArray, geometry, count }: Batch) => {
    gl.bindVertexArray(fillArray);
    gl.drawArraysInstanced(gl.TRIANGLES, 0, geometry.corners, count);
  };
  const line = ({ lineArray, geometry, count }: Batch) => {
    gl.bindVertexArray(lineArray);
    gl.drawArraysInstanced(gl.LINES, 0, geometry.lineEnds, count);
  };

  return {
    isLost: () => gl.isContextLost(),
    setLayer(name: LayerName, bricks: readonly DrawnBrick[]) {
      release(layers[name]);
      layers[name] = [...gather(bricks)].flatMap(([kind, sources]) =>
        [...sources].map(([source, values]): Batch => {
          const geometry = geometryOf(source);
          const instances = upload(new Float32Array(values));
          return {
            kind,
            geometry,
            instances,
            count: values.length / FLOATS_PER_INSTANCE,
            fillArray: arrayFor(
              fillProgram,
              geometry.fill,
              [
                ['position', 3],
                ['normal', 3],
              ],
              instances,
            ),
            lineArray: arrayFor(lineProgram, geometry.lines, [['position', 3]], instances),
          };
        }),
      );
      releaseUnusedGeometries();
    },
    /** light 는 빛이 오는 쪽이고 shift 는 live 만 옮기는 거리다 */
    draw({ eye, matrix }: Camera, light: readonly number[], shift: readonly number[]) {
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

      gl.useProgram(lineProgram);
      gl.uniformMatrix4fv(gl.getUniformLocation(lineProgram, 'view'), false, matrix);
      gl.useProgram(fillProgram);
      gl.uniformMatrix4fv(gl.getUniformLocation(fillProgram, 'view'), false, matrix);
      gl.uniform3fv(gl.getUniformLocation(fillProgram, 'eye'), eye);
      gl.uniform3fv(gl.getUniformLocation(fillProgram, 'key'), light);

      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.disable(gl.BLEND);
      eachBatch(['solid', 'plainSolid'], shift, fill, fillProgram);

      // 투명한 브릭은 가장 가까운 면만 남긴다. 순서대로 줄 세우지 않아도 속의 면이 비치지 않는다
      gl.colorMask(false, false, false, false);
      eachBatch(['clear', 'plainClear'], shift, fill, fillProgram);
      gl.colorMask(true, true, true, true);
      gl.enable(gl.BLEND);
      eachBatch(['clear', 'plainClear'], shift, fill, fillProgram);
      gl.disable(gl.POLYGON_OFFSET_FILL);

      gl.useProgram(lineProgram);
      const nudge = gl.getUniformLocation(lineProgram, 'nudge');
      const isOutline = gl.getUniformLocation(lineProgram, 'isOutline');
      gl.uniform2f(nudge, 0, 0);
      gl.uniform1f(isOutline, 0);
      eachBatch(['solid', 'clear'], shift, line, lineProgram);
      gl.uniform1f(isOutline, 1);
      eachBatch(['wire'], shift, line, lineProgram);
      for (const [x, y] of OUTLINE_NUDGES) {
        gl.uniform2f(nudge, (x * 2 * OUTLINE_RADIUS * canvas.height) / canvas.width, y * 2 * OUTLINE_RADIUS);
        eachBatch(['outline'], shift, line, lineProgram);
      }
    },
    /** 화면을 떠나면 그래픽 메모리를 통째로 놓아준다 */
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
