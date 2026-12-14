import { createCamera } from './camera';
import { toRgb } from './figureRenderer';
import type { Piece } from './figureShape';
import { FLOATS_PER_VERTEX, rotation, type Vector } from './geometry';
import { PAD_WIDTH } from './torsoDrawing';

const KEY_LIGHT = [-0.415, 0.679, 0.604] as const;
/** 몸통 앞면의 높이와 깊이. 도안을 여기에 붙인다 */
const TORSO_FRONT = 0.5;
/** 얼굴 그림이 머리를 감싸는 폭 */
const FACE_REACH = 0.86;

interface FlatTriangle {
  depth: number;
  color: string;
  corners: readonly (readonly [number, number])[];
}

/** 3D 를 쓸 수 없는 기기에서 앞모습을 그린다. 먼 면부터 칠하고, 몸통 앞면에서 나눠 도안을 사이에 끼운다 */
export function createFlatFigure(canvas: HTMLCanvasElement) {
  const { width, height } = canvas;
  const sheet = () => Object.assign(document.createElement('canvas'), { width, height });
  const [behind, inFront] = [sheet(), sheet()];
  let torsoAt: Vector = [0, 0, 0];
  let project = (_x: number, _y: number, _z: number): [number, number] => [0, 0];

  const flatten = (piece: Piece): FlatTriangle[] => {
    const matrix = rotation(piece.turn);
    const [red, green, blue] = toRgb(piece.color);
    const triangles: FlatTriangle[] = [];
    const turned = (start: number, scaled: boolean) => {
      const local = [0, 1, 2].map((axis) => (piece.shape[start + axis] ?? 0) * (scaled ? (piece.scale[axis] ?? 1) : 1));
      return [0, 1, 2].map((row) =>
        local.reduce((sum, value, column) => sum + value * (matrix[column * 3 + row] ?? 0), 0),
      );
    };
    for (let start = 0; start < piece.shape.length; start += FLOATS_PER_VERTEX * 3) {
      const points = [0, 1, 2].map((corner) =>
        turned(start + corner * FLOATS_PER_VERTEX, true).map((value, axis) => value + (piece.at[axis] ?? 0)),
      );
      const normal = turned(start + 3, false);
      const facing = piece.surface !== 'plain' && (normal[2] ?? 0) < 0 ? -1 : 1;
      if ((normal[2] ?? 0) * facing < -0.01) continue;
      const light = KEY_LIGHT.reduce((sum, value, axis) => sum + value * (normal[axis] ?? 0) * facing, 0);
      const tone = 0.62 + 0.42 * Math.max(0, light);
      triangles.push({
        depth: points.reduce((sum, point) => sum + (point[2] ?? 0), 0) / 3,
        color: `rgb(${[red, green, blue].map((value) => Math.round(Math.min(1, value * tone) * 255)).join(' ')})`,
        corners: points.map(([x = 0, y = 0, z = 0]) => project(x, y, z)),
      });
    }
    return triangles;
  };

  const paint = (target: HTMLCanvasElement, triangles: FlatTriangle[]) => {
    const context = target.getContext('2d');
    if (!context) return;
    for (const { color, corners } of triangles) {
      context.fillStyle = color;
      context.strokeStyle = color;
      context.beginPath();
      corners.forEach((corner) => context.lineTo(...corner));
      context.closePath();
      context.fill();
      // 면 사이에 바탕이 비치지 않게 가장자리를 덮는다
      context.stroke();
    }
  };

  return {
    setPieces(pieces: readonly Piece[], face: HTMLCanvasElement, zoom: number) {
      const camera = createCamera(width / height, zoom);
      project = (x, y, z) => {
        const [screenX, screenY] = camera.project([x, y, z]);
        return [((screenX + 1) / 2) * width, ((1 - screenY) / 2) * height];
      };
      torsoAt = pieces.find(({ surface }) => surface === 'torso')?.at ?? torsoAt;
      const visible = pieces.filter(({ surface }) => surface !== 'shadow' && surface !== 'clear');
      const sorted = (chosen: readonly Piece[], isFront: boolean) =>
        chosen
          .flatMap(flatten)
          .filter(({ depth }) => depth > TORSO_FRONT + 0.01 === isFront)
          .sort((a, b) => a.depth - b.depth);
      [behind, inFront].forEach((target) => target.getContext('2d')?.clearRect(0, 0, width, height));
      paint(behind, sorted(visible, false));

      // 몸의 앞쪽, 얼굴, 부품의 앞쪽 순서로 칠한다. 모자챙은 이마를 덮고 얼굴은 가리지 않는다
      const isPart = ({ surface }: Piece) => surface === 'thin';
      paint(
        inFront,
        sorted(
          visible.filter((piece) => !isPart(piece)),
          true,
        ),
      );
      const head = pieces.find(({ surface }) => surface === 'face');
      if (head) {
        const reach = head.scale[0] * FACE_REACH;
        const [left, top] = project(head.at[0] - reach, head.at[1] + head.scale[1], head.scale[2]);
        const [right, bottom] = project(head.at[0] + reach, head.at[1] - head.scale[1], head.scale[2]);
        inFront.getContext('2d')?.drawImage(face, left, top, right - left, bottom - top);
      }
      paint(inFront, sorted(visible.filter(isPart), true));
    },
    draw(torso: HTMLCanvasElement) {
      const context = canvas.getContext('2d');
      if (!context) return;
      const [left, top] = project(torsoAt[0] - PAD_WIDTH / 2 / 384, torsoAt[1] + (341 / 311) * 0.8, TORSO_FRONT);
      const [right, bottom] = project(torsoAt[0] + PAD_WIDTH / 2 / 384, torsoAt[1] - (341 / 311) * 0.8, TORSO_FRONT);
      const [shoulder, waist] = [
        [0.758, 0.8],
        [1, -0.8],
      ].map(([x = 0, y = 0]) => [
        project(torsoAt[0] - x, torsoAt[1] + y, TORSO_FRONT),
        project(torsoAt[0] + x, torsoAt[1] + y, TORSO_FRONT),
      ]);

      context.clearRect(0, 0, width, height);
      context.drawImage(behind, 0, 0);
      context.save();
      context.beginPath();
      [shoulder?.[0], shoulder?.[1], waist?.[1], waist?.[0]].forEach((corner) => corner && context.lineTo(...corner));
      context.clip();
      context.drawImage(torso, 0, 0, torso.width, torso.height, left, top, right - left, bottom - top);
      context.restore();
      context.drawImage(inFront, 0, 0);
    },
  };
}
