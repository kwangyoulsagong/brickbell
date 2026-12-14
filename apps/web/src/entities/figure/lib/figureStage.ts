import type { Face } from '../model/palette';
import { createCamera, zoomFor } from './camera';
import { drawFace, FACE_SIZE } from './faceDrawing';
import { createFigureRenderer } from './figureRenderer';
import type { Piece } from './figureShape';
import type { Vector } from './geometry';
import { createFlatFigure } from './flatFigure';
import { PAD_HEIGHT, PAD_WIDTH } from './torsoDrawing';
import type { TorsoSheet } from './torsoSheet';

/** 화면이 아무리 선명해도 이보다 크게 그리지 않는다 */
const STAGE_WIDTH = 680;
const STAGE_HEIGHT = 725;
const TORSO_WIDTH = 640;
const TORSO_HEIGHT = 520;

const START_YAW = 0.34;
const RADIANS_PER_PIXEL = 0.012;
/** 화살표 한 번에 14도 */
const KEY_TURN = (14 / 180) * Math.PI;
const SPIN_DECAY = 0.9;
/** 멈췄다가 놓으면 돌지 않는다. 원하는 각도에 맞춰 놓을 수 있어야 한다 */
const REST_MILLISECONDS = 80;
const SLOWEST_SPIN = 0.0015;
const LEAP_MILLISECONDS = 420;
const LEAP_HEIGHT = 0.35;
const TURN_MILLISECONDS = 420;
/** 등에 멘 것이 잘 보이는 각도 */
const BACK_YAW = Math.PI - 0.5;
/** 이보다 돌아가 있으면 상체 그림이 보이지 않는다 */
const SIDEWAYS = 1.1;

/** 몸통 한가운데에서 목과 허리까지의 높이, 그리고 폭 */
const NECK = 0.8;
const WAIST = -0.9;
const TORSO_HALF_WIDTH = 1;

export type BodyArea = 'head' | 'torso' | 'hand' | 'legs';

export type FigureStage = ReturnType<typeof createFigureStage>;

const makeCanvas = (width: number, height: number) =>
  Object.assign(document.createElement('canvas'), { width, height });

/**
 * 피겨를 보여 주고 돌린다. 바뀐 것이 있을 때만 한 장 그린다.
 * 가만히 있거나, 탭이 가려졌거나, 화면 밖이면 아무 일도 하지 않는다.
 */
export function createFigureStage(container: HTMLElement, sheet: TorsoSheet) {
  // 한 번 놓아준 그래픽 자리는 다시 쓸 수 없어서 캔버스를 매번 새로 만든다
  const canvas = makeCanvas(STAGE_WIDTH, STAGE_HEIGHT);
  canvas.className = 'mx-auto block h-full max-w-full object-contain';
  container.append(canvas);
  let renderer = createFigureRenderer(canvas);
  const flat = renderer ? null : createFlatFigure(canvas);

  const torso = makeCanvas(TORSO_WIDTH, TORSO_HEIGHT);
  const face = makeCanvas(FACE_SIZE, FACE_SIZE);
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let yaw = START_YAW;
  let spin = 0;
  let zoom = 1;
  /** 몸통이 놓인 자리. 옆에 물건을 두거나 다리를 바꾸면 움직인다 */
  let torsoAt: Vector = [0, 0, 0];
  let turning: { from: number; to: number; start: number } | null = null;
  let heldAt: number | null = null;
  let draggedAt = 0;
  let shown: readonly Piece[] = [];
  /** 부품을 받아 입히는 중인 일. 카드는 이것이 끝난 모습을 찍는다 */
  let dressing: Promise<void> = Promise.resolve();
  let leapStart = -Infinity;
  let frame = 0;
  let isOnScreen = true;
  let isTorsoStale = true;

  const refreshTorso = () => {
    if (!isTorsoStale) return;
    isTorsoStale = false;
    const context = torso.getContext('2d');
    if (!context) return;
    context.setTransform(TORSO_WIDTH / PAD_WIDTH, 0, 0, TORSO_HEIGHT / PAD_HEIGHT, 0, 0);
    sheet.paint(context);
    renderer?.setTorso(torso);
  };

  const render = (angle: number, lift: number) => {
    refreshTorso();
    if (renderer) renderer.draw({ yaw: angle, lift, zoom });
    else flat?.draw(torso);
  };

  const wake = () => {
    if (frame === 0 && isOnScreen && !document.hidden) frame = requestAnimationFrame(tick);
  };

  const turnTo = (angle: number) => {
    // 가까운 쪽으로 돈다
    const to = angle + Math.round((yaw - angle) / (Math.PI * 2)) * Math.PI * 2;
    if (Math.abs(to - yaw) < 0.01) return;
    spin = 0;
    turning = { from: yaw, to, start: performance.now() };
    wake();
  };

  const tick = (now: number) => {
    frame = 0;
    if (turning) {
      const done = isCalm ? 1 : Math.min(1, Math.max(0, (now - turning.start) / TURN_MILLISECONDS));
      yaw = turning.from + (turning.to - turning.from) * (1 - (1 - done) ** 3);
      if (done === 1) turning = null;
    }
    if (heldAt === null) {
      yaw += spin;
      spin = Math.abs(spin) > SLOWEST_SPIN ? spin * SPIN_DECAY : 0;
    }
    const progress = (now - leapStart) / LEAP_MILLISECONDS;
    const isLeaping = !isCalm && progress < 1;
    render(yaw, isLeaping ? Math.sin(Math.max(0, progress) * Math.PI) * LEAP_HEIGHT : 0);
    if (turning || isLeaping || (heldAt === null && spin !== 0)) wake();
  };

  const unsubscribe = sheet.subscribe(() => {
    isTorsoStale = true;
    wake();
  });
  const observer = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? true;
    wake();
  });
  observer.observe(container);
  document.addEventListener('visibilitychange', wake);

  // 휴대폰에서 다른 앱에 다녀오면 그래픽 메모리를 잃을 수 있다. 돌려받으면 처음부터 다시 올린다
  const handleContextLost = (event: Event) => event.preventDefault();
  const handleContextRestored = () => {
    renderer = createFigureRenderer(canvas);
    renderer?.setFace(face);
    renderer?.setPieces(shown);
    isTorsoStale = true;
    wake();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  return {
    canTurn: renderer !== null,
    waitFor(work: Promise<void>) {
      dressing = work;
    },
    show(pieces: readonly Piece[], nextFace: Face, { isLeaping }: { isLeaping: boolean }) {
      const context = face.getContext('2d');
      if (context) drawFace(context, nextFace);
      shown = pieces;
      zoom = zoomFor(pieces);
      torsoAt = pieces.find(({ surface }) => surface === 'torso')?.at ?? torsoAt;
      renderer?.setFace(face);
      renderer?.setPieces(pieces);
      flat?.setPieces(pieces, face, zoom);
      if (isLeaping) leapStart = performance.now();
      wake();
    },
    grab(x: number) {
      heldAt = x;
      spin = 0;
      turning = null;
    },
    drag(x: number) {
      if (heldAt === null) return;
      spin = (x - heldAt) * RADIANS_PER_PIXEL;
      yaw += spin;
      heldAt = x;
      draggedAt = performance.now();
      wake();
    },
    release() {
      if (heldAt === null) return;
      heldAt = null;
      if (isCalm || performance.now() - draggedAt > REST_MILLISECONDS) spin = 0;
      wake();
    },
    nudge(direction: -1 | 1) {
      yaw += direction * KEY_TURN;
      wake();
    },
    /** 그리는 동안 뒷모습을 보고 있으면 앞으로 돌린다 */
    faceFront() {
      const turned = Math.abs(Math.atan2(Math.sin(yaw), Math.cos(yaw)));
      if (turned > SIDEWAYS) turnTo(START_YAW);
    },
    faceBack: () => turnTo(BACK_YAW),
    /** 화면에서 누른 자리가 몸의 어디인지. 깊이는 몰라도 높이와 폭이면 충분하다 */
    areaAt(clientX: number, clientY: number): BodyArea {
      const { left, top, width, height } = canvas.getBoundingClientRect();
      // 그림은 비율을 지키며 칸 가운데에 놓인다. 남는 띠를 빼고 잰다
      const scale = Math.min(width / STAGE_WIDTH, height / STAGE_HEIGHT);
      const { project } = createCamera(STAGE_WIDTH / STAGE_HEIGHT, zoom);
      const x = (clientX - left - width / 2) / ((STAGE_WIDTH * scale) / 2);
      const y = (top + height / 2 - clientY) / ((STAGE_HEIGHT * scale) / 2);
      const at = (aside: number, up: number) =>
        project([torsoAt[0] * Math.cos(yaw) + aside, torsoAt[1] + up, -torsoAt[0] * Math.sin(yaw)]);
      if (y > at(0, NECK)[1]) return 'head';
      if (y < at(0, WAIST)[1]) return 'legs';
      const middle = at(0, 0)[0];
      return Math.abs(x - middle) > at(TORSO_HALF_WIDTH, 0)[0] - middle ? 'hand' : 'torso';
    },
    /** 카드에 넣을 모습. 보고 있는 각도와 상관없이 앞에서 살짝 비껴 본다 */
    async takePicture(): Promise<HTMLCanvasElement> {
      // 기다리는 사이에 또 고르면 그것까지 기다린다
      let waited: Promise<void> | null = null;
      while (waited !== dressing) {
        waited = dressing;
        await waited;
      }
      if (renderer?.isLost()) throw new Error('그래픽 메모리를 잃어서 피겨를 그릴 수 없다');
      const picture = makeCanvas(STAGE_WIDTH, STAGE_HEIGHT);
      render(START_YAW, 0);
      picture.getContext('2d')?.drawImage(canvas, 0, 0);
      wake();
      return picture;
    },
    dispose() {
      cancelAnimationFrame(frame);
      frame = -1;
      unsubscribe();
      observer.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer?.dispose();
      canvas.remove();
    },
  };
}
