import { createCamera } from './camera';
import type { Piece } from './figureShape';
import { FLOATS_PER_VERTEX, rotation, type Shape } from './geometry';

const VERTEX_SHADER = `#version 300 es
in vec3 position, normal;
uniform mat4 view;
uniform mat3 turn;
uniform vec3 offset, scale;
uniform float yaw;
out vec3 worldNormal, local, world;
out float front;
void main() {
  local = position;
  vec3 placed = turn * (position * scale) + offset;
  vec3 direction = turn * normalize(normal / scale);
  front = normal.z;
  float c = cos(yaw), s = sin(yaw);
  mat3 spin = mat3(c, 0, -s, 0, 1, 0, s, 0, c);
  world = spin * placed;
  worldNormal = spin * direction;
  gl_Position = view * vec4(world, 1);
}`;

const FRAGMENT_SHADER = `#version 300 es
precision highp float;
in vec3 worldNormal, local, world;
in float front;
uniform vec3 color, eye;
uniform int surface;
uniform sampler2D image;
out vec4 result;
void main() {
  if (surface == 3) {
    result = vec4(.1, .13, .17, .34 * smoothstep(1., .15, length(local.xz)));
    return;
  }
  vec3 base = color;
  if (surface == 1 && front > .9) {
    base = texture(image, vec2(.5 + local.x / 840. * 384., (341. - local.y * 311.) / 682.)).rgb;
  }
  if (surface == 2 && local.z > .1) {
    vec4 ink = texture(image, vec2(.5 + atan(local.x, local.z) * .42, .5 - local.y * .5));
    base = mix(base, ink.rgb, ink.a);
  }
  base = pow(base * .96, vec3(2.2));
  vec3 n = normalize(worldNormal), toEye = normalize(eye - world);
  if (surface >= 4 && dot(n, toEye) < 0.) n = -n;
  vec3 key = normalize(vec3(-.55, .9, .8)), fill = normalize(vec3(.9, .25, .35));
  float lit = max(dot(n, key), 0.), filled = max(dot(n, fill), 0.) * .22;
  vec3 ambient = mix(vec3(.25, .25, .28), vec3(.47, .49, .53), .5 + .5 * n.y);
  float glance = max(dot(n, normalize(key + toEye)), 0.);
  float shine = pow(glance, 70.) * .55 + pow(glance, 14.) * .09;
  float rim = pow(1. - max(dot(n, toEye), 0.), 3.5) * .2;
  vec3 light = base * (ambient + lit * .7 + filled) + shine + rim * vec3(.8, .9, 1.);
  result = vec4(pow(min(light, vec3(1)), vec3(1. / 2.2)), surface == 5 ? .28 + shine + rim : 1.);
}`;

const UNIFORMS = ['view', 'turn', 'offset', 'scale', 'yaw', 'color', 'eye', 'surface', 'image'] as const;
const SURFACE_CODE = { plain: 0, torso: 1, face: 2, shadow: 3, thin: 4, clear: 5 } as const satisfies Record<
  Piece['surface'],
  number
>;
const TORSO_UNIT = 0;
const FACE_UNIT = 1;

export type FigureRenderer = NonNullable<ReturnType<typeof createFigureRenderer>>;

export const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

function createProgram(gl: WebGL2RenderingContext): WebGLProgram | null {
  const program = gl.createProgram();
  for (const [type, source] of [
    [gl.VERTEX_SHADER, VERTEX_SHADER],
    [gl.FRAGMENT_SHADER, FRAGMENT_SHADER],
  ] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  return gl.getProgramParameter(program, gl.LINK_STATUS) ? program : null;
}

/** 3D 를 쓸 수 없는 기기면 null. 부르는 쪽이 앞모습 그림으로 바꾼다 */
export function createFigureRenderer(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext('webgl2', { antialias: true, alpha: true });
  const program = gl && createProgram(gl);
  if (!gl || !program) return null;

  gl.useProgram(program);
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uniforms = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Record<
    (typeof UNIFORMS)[number],
    WebGLUniformLocation | null
  >;
  const attributes = [gl.getAttribLocation(program, 'position'), gl.getAttribLocation(program, 'normal')];

  const upload = (shape: Shape) => {
    const vertexArray = gl.createVertexArray();
    const buffer = gl.createBuffer();
    gl.bindVertexArray(vertexArray);
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, shape, gl.STATIC_DRAW);
    attributes.forEach((attribute, index) => {
      gl.enableVertexAttribArray(attribute);
      gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, FLOATS_PER_VERTEX * 4, index * 3 * 4);
    });
    return { vertexArray, buffer };
  };
  const uploaded = new Map<Shape, ReturnType<typeof upload>>();
  let pieces: readonly Piece[] = [];

  const textures = [TORSO_UNIT, FACE_UNIT].map((unit) => {
    const texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return texture;
  });
  const setImage = (unit: number, source: HTMLCanvasElement) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, textures[unit] ?? null);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
  };

  return {
    isLost: () => gl.isContextLost(),
    setTorso: (source: HTMLCanvasElement) => setImage(TORSO_UNIT, source),
    setFace: (source: HTMLCanvasElement) => setImage(FACE_UNIT, source),
    /** 벗은 부품의 그래픽 메모리는 바로 놓아준다 */
    setPieces(next: readonly Piece[]) {
      pieces = next;
      const needed = new Set(next.map(({ shape }) => shape));
      for (const [shape, { vertexArray, buffer }] of uploaded) {
        if (needed.has(shape)) continue;
        gl.deleteVertexArray(vertexArray);
        gl.deleteBuffer(buffer);
        uploaded.delete(shape);
      }
      for (const shape of needed) if (!uploaded.has(shape)) uploaded.set(shape, upload(shape));
    },
    draw({ yaw, lift, zoom }: { yaw: number; lift: number; zoom: number }) {
      const { eye, matrix } = createCamera(canvas.width / canvas.height, zoom);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(uniforms.view, false, matrix);
      gl.uniform3fv(uniforms.eye, eye);
      gl.uniform1f(uniforms.yaw, yaw);
      for (const { shape, color, at, scale, turn, surface } of pieces) {
        const isShadow = surface === 'shadow';
        const isSeeThrough = isShadow || surface === 'clear';
        gl.bindVertexArray(uploaded.get(shape)?.vertexArray ?? null);
        gl.uniform3fv(uniforms.color, toRgb(color));
        gl.uniform3f(uniforms.offset, at[0], at[1] + (isShadow ? 0 : lift), at[2]);
        gl.uniform3fv(uniforms.scale, scale);
        gl.uniformMatrix3fv(uniforms.turn, false, rotation(turn));
        gl.uniform1i(uniforms.surface, SURFACE_CODE[surface]);
        gl.uniform1i(uniforms.image, surface === 'face' ? FACE_UNIT : TORSO_UNIT);
        gl.depthMask(!isSeeThrough);
        gl.drawArrays(gl.TRIANGLES, 0, shape.length / FLOATS_PER_VERTEX);
      }
      gl.depthMask(true);
    },
    /** 화면을 떠나면 그래픽 메모리를 통째로 놓아준다 */
    dispose() {
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    },
  };
}
