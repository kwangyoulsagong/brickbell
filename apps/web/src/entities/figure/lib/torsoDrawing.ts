import { STICKERS } from '../model/stickers';
import type { FigureOperation, PadPoint } from '../model/types';

/** 도안 종이의 크기. 실제 몸통처럼 아래 16, 위 12, 높이 12.8 의 비율이다 */
export const PAD_WIDTH = 840;
export const PAD_HEIGHT = 682;
const PAD_TOP = 30;
const PAD_BOTTOM = 652;
/** 가운데에 붙인 스티커는 양쪽으로 나누지 않는다 */
const CENTER_RANGE = 30;
const WORD_MAX_WIDTH = 560;

export const FIGURE_FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';

const GUIDE_COLOR = '#e5e8eb';
const OUTLINE_COLOR = '#8b95a1';

function traceTorso(context: CanvasRenderingContext2D) {
  context.beginPath();
  context.moveTo(142, PAD_TOP);
  context.lineTo(698, PAD_TOP);
  context.quadraticCurveTo(711, PAD_TOP, 713, 44);
  context.lineTo(803, 634);
  context.quadraticCurveTo(805, PAD_BOTTOM, 788, PAD_BOTTOM);
  context.lineTo(52, PAD_BOTTOM);
  context.quadraticCurveTo(35, PAD_BOTTOM, 37, 634);
  context.lineTo(127, 44);
  context.quadraticCurveTo(129, PAD_TOP, 142, PAD_TOP);
  context.closePath();
}

const mirror = ([x, y]: PadPoint): PadPoint => [PAD_WIDTH - x, y];

function strokePoints(context: CanvasRenderingContext2D, points: readonly PadPoint[]) {
  const [first] = points;
  if (!first) return;
  context.beginPath();
  context.moveTo(...first);
  points.slice(1).forEach((point) => context.lineTo(...point));
  // 한 번 톡 찍은 것도 점으로 보인다
  if (points.length === 1) context.lineTo(first[0] + 0.1, first[1]);
  context.stroke();
}

function stampSticker(context: CanvasRenderingContext2D, path: string, size: number, [x, y]: PadPoint) {
  context.save();
  context.translate(x - size / 2, y - size / 2);
  context.scale(size / 100, size / 100);
  context.fill(new Path2D(path), 'evenodd');
  context.restore();
}

export function drawOperation(context: CanvasRenderingContext2D, operation: FigureOperation) {
  context.fillStyle = operation.color;
  context.strokeStyle = operation.color;

  if (operation.type === 'stroke') {
    context.lineWidth = operation.width;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    strokePoints(context, operation.points);
    if (operation.isMirrored) strokePoints(context, operation.points.map(mirror));
  } else if (operation.type === 'sticker') {
    stampSticker(context, STICKERS[operation.sticker], operation.size, operation.at);
    const isCentered = Math.abs(operation.at[0] - PAD_WIDTH / 2) <= CENTER_RANGE;
    if (operation.isMirrored && !isCentered) {
      stampSticker(context, STICKERS[operation.sticker], operation.size, mirror(operation.at));
    }
  } else {
    context.font = `800 ${operation.size}px ${FIGURE_FONT}`;
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    context.fillText(operation.word, ...operation.at, WORD_MAX_WIDTH);
  }
}

/** 몸통 모양으로 잘라 낸 안쪽에 그린다 */
export function paintTorso(
  context: CanvasRenderingContext2D,
  paintInside: () => void,
  { hasGuide }: { hasGuide: boolean },
) {
  context.save();
  traceTorso(context);
  context.clip();
  paintInside();
  if (hasGuide) {
    context.strokeStyle = GUIDE_COLOR;
    context.lineWidth = 3;
    context.setLineDash([12, 12]);
    context.beginPath();
    context.moveTo(PAD_WIDTH / 2, PAD_TOP);
    context.lineTo(PAD_WIDTH / 2, PAD_BOTTOM);
    context.stroke();
  }
  context.restore();
  traceTorso(context);
  context.strokeStyle = OUTLINE_COLOR;
  context.lineWidth = 5;
  context.stroke();
}

export function fillPaper(context: CanvasRenderingContext2D) {
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, PAD_WIDTH, PAD_HEIGHT);
}

/** 그린 것 전부를 처음부터 그린다. 카드의 순서 그림에 쓴다 */
export function drawTorso(context: CanvasRenderingContext2D, operations: readonly FigureOperation[]) {
  paintTorso(
    context,
    () => {
      fillPaper(context);
      operations.forEach((operation) => drawOperation(context, operation));
    },
    { hasGuide: false },
  );
}
