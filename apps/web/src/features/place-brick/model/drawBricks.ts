import {
  expandAssembly,
  findColor,
  isAssemblyShape,
  type BrickDraft,
  type BrickShape,
  type BuildWorld,
  type ConnectorShape,
  type DrawnBrick,
} from '@/entities/brick';

type Rgb = readonly [number, number, number];

const CLEAR_OPACITY = 0.6;
/** 지난 단계를 볼 때 뒤 단계의 브릭. 지우면 보이지 않는 브릭에 부딪히는 까닭을 알 수 없다 */
export const LATER_OPACITY = 0.15;

export const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

export interface DrawStyle {
  outline?: Rgb;
  /** 1 이면 제 색 그대로. 흐리게 그릴 때 곱한다 */
  fade?: number;
  isPlain?: boolean;
}

interface Sources {
  parts: ReadonlyMap<string, BrickShape>;
  shapeOf: (part: string) => ConnectorShape | undefined;
}

/** 부품 하나 */
function drawPart(sources: Sources, piece: BrickDraft, covered: ReadonlySet<number>, style: DrawStyle) {
  const shape = sources.parts.get(piece.part);
  const color = findColor(piece.color);
  if (!shape || !color) return [];
  const opacity = (color.isClear ? CLEAR_OPACITY : 1) * (style.fade ?? 1);
  const drawn: DrawnBrick = {
    shape,
    at: piece.at,
    turn: piece.turn,
    rgb: toRgb(color.hex),
    opacity,
    coveredStuds: covered,
  };
  if (style.outline) drawn.outline = style.outline;
  if (style.isPlain) drawn.isPlain = true;
  return [drawn];
}

/** 놓인 브릭이나 끼운 덩어리를 그릴 부품들로 바꾼다. 덩어리는 펼친다 */
export function drawBrick(
  sources: Sources,
  world: BuildWorld,
  brick: BrickDraft & { key?: number },
  style: DrawStyle = {},
): DrawnBrick[] {
  const shape = sources.shapeOf(brick.part);
  if (!shape) return [];
  const isSeeThrough = (other: number) => {
    const solid = world.solids.get(other);
    if (!solid || isAssemblyShape(solid.shape)) return false;
    return findColor(solid.brick.color)?.isClear ?? false;
  };
  const covered = brick.key === undefined ? new Set<number>() : world.coveredStuds(brick.key, isSeeThrough);
  if (!isAssemblyShape(shape)) return drawPart(sources, brick, covered, style);
  return expandAssembly(brick, shape, covered).flatMap((piece) => drawPart(sources, piece, piece.hiddenStuds, style));
}
