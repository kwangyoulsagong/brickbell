import type { Face } from '../model/palette';

export const FACE_SIZE = 512;
const INK = '#15181c';
const CENTER = FACE_SIZE / 2;
const EYE_DISTANCE = 56;
const EYE_Y = 226;

type Draw = CanvasRenderingContext2D;

function strokePath(context: Draw, width: number, trace: () => void) {
  context.lineWidth = width;
  context.beginPath();
  trace();
  context.stroke();
}

function drawEye(context: Draw, face: Face, x: number) {
  if (face === '졸린 얼굴') {
    strokePath(context, 9, () => {
      context.moveTo(x - 20, EYE_Y);
      context.quadraticCurveTo(x, EYE_Y + 14, x + 20, EYE_Y);
    });
  } else {
    context.fillStyle = INK;
    context.beginPath();
    context.arc(x, EYE_Y, face === '놀란 얼굴' ? 20 : 17, 0, Math.PI * 2);
    context.fill();
    context.fillStyle = '#ffffff';
    context.beginPath();
    context.arc(x + 6, EYE_Y - 6, 5, 0, Math.PI * 2);
    context.fill();
  }
  const browY = EYE_Y - (face === '놀란 얼굴' ? 54 : 38);
  strokePath(context, 7, () => {
    context.moveTo(x - 20, browY);
    context.quadraticCurveTo(x, browY - 12, x + 20, browY);
  });
}

function drawMouth(context: Draw, face: Face) {
  if (face === '놀란 얼굴') {
    context.fillStyle = INK;
    context.beginPath();
    context.ellipse(CENTER, 326, 20, 26, 0, 0, Math.PI * 2);
    context.fill();
    return;
  }
  const reach = face === '졸린 얼굴' ? 30 : 56;
  strokePath(context, 9, () => {
    context.moveTo(CENTER - reach, 306);
    context.quadraticCurveTo(CENTER, 306 + reach * 0.95, CENTER + reach, 306);
  });
}

/** 얼굴은 모두 우리가 그린다. 특정 인물을 떠올리게 하지 않는다 — legal.md §3 */
export function drawFace(context: Draw, face: Face) {
  context.clearRect(0, 0, FACE_SIZE, FACE_SIZE);
  context.strokeStyle = INK;
  context.lineCap = 'round';
  [-1, 1].forEach((side) => drawEye(context, face, CENTER + side * EYE_DISTANCE));
  drawMouth(context, face);
  if (face !== '안경 쓴 얼굴') return;

  [-1, 1].forEach((side) =>
    strokePath(context, 9, () => context.arc(CENTER + side * EYE_DISTANCE, EYE_Y, 38, 0, Math.PI * 2)),
  );
  strokePath(context, 9, () => {
    context.moveTo(CENTER - 18, EYE_Y - 4);
    context.lineTo(CENTER + 18, EYE_Y - 4);
  });
}
