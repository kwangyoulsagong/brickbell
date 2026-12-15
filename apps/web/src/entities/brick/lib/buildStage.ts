import type { Box } from './brickFile';
import { createBrickRenderer, LAYER_NAMES, type DrawnBrick, type LayerName } from './brickRenderer';
import type { Ray } from './buildWorld';
import { createCamera, limitView, panView, START_PITCH, START_YAW, viewOf, type Camera, type View } from './orbit';
import { FACING_VECTORS, type Steps } from './turns';
import { STEPS_PER_UNIT } from './brickFile';

/** 화면이 아무리 선명해도 이보다 크게 그리지 않는다 */
const LONGEST_SIDE = 1280;
const RADIANS_PER_PIXEL = 0.008;
const DROP_MILLISECONDS = 120;
/** 놓일 때 내려앉는 거리. 장면에서 4px 쯤이다 */
const DROP_PIXELS = 4;
/** 빛은 보는 사람의 왼쪽 위에서 온다. 돌려도 어두운 면만 보이지 않는다 */
const LIGHT_ASIDE = -0.75;
const LIGHT_HEIGHT = 1.05;

export type BuildStage = ReturnType<typeof createBuildStage>;

function lightFrom(yaw: number): [number, number, number] {
  const turn = yaw + LIGHT_ASIDE;
  const length = Math.hypot(1, LIGHT_HEIGHT);
  return [Math.sin(turn) / length, LIGHT_HEIGHT / length, Math.cos(turn) / length];
}

/**
 * 쌓은 것을 보여 주고 돌린다. 바뀐 것이 있을 때만 한 장 그린다.
 * 가만히 있거나, 탭이 가려졌거나, 화면 밖이면 아무 일도 하지 않는다.
 */
/** 장면의 한 점이 그림의 어디에 오는지. 왼쪽 위가 0 이고 단위는 그림의 px 다 */
export type Projector = (point: Steps) => [x: number, y: number];

function projectorOf(camera: Camera, width: number, height: number): Projector {
  return ([x, y, z]) => {
    const [across, up] = camera.project([x / STEPS_PER_UNIT, y / STEPS_PER_UNIT, z / STEPS_PER_UNIT]);
    return [((across + 1) / 2) * width, ((1 - up) / 2) * height];
  };
}

/** takePicture 로 그린 그림에서 쓰는 Projector. 설명서의 화살표와 덩어리 윤곽을 그 위에 그린다 */
export function pictureProjector(bounds: Box, angle: Pick<View, 'yaw' | 'pitch'>, width: number, height: number) {
  const aspectRatio = width / height;
  return projectorOf(createCamera(viewOf(bounds, aspectRatio, angle), aspectRatio), width, height);
}

export function createBuildStage(container: HTMLElement) {
  // 한 번 놓아준 그래픽 자리는 다시 쓸 수 없어서 캔버스를 매번 새로 만든다
  const canvas = document.createElement('canvas');
  canvas.className = 'block size-full';
  container.append(canvas);
  let renderer = createBrickRenderer(canvas);
  const isCalm = matchMedia('(prefers-reduced-motion: reduce)').matches;

  const layers: Record<LayerName, readonly DrawnBrick[]> = { back: [], still: [], live: [] };
  let view: View = { yaw: START_YAW, pitch: START_PITCH, distance: 40, target: [0, 0, 0] };
  let drop: { start: number; facing: number; onLanded: () => void } | null = null;
  let frame = 0;
  let isOnScreen = true;
  let isDisposed = false;

  const size = () => container.getBoundingClientRect();
  const aspect = () => (canvas.height > 0 ? canvas.width / canvas.height : 1);
  const camera = (): Camera => createCamera(view, aspect());

  const shiftAt = (now: number): number[] => {
    if (!drop) return [0, 0, 0];
    const left = 1 - Math.min(1, Math.max(0, (now - drop.start) / DROP_MILLISECONDS));
    const height = (DROP_PIXELS / Math.max(1, size().height)) * view.distance * 0.62;
    return (FACING_VECTORS[drop.facing] ?? [0, 1, 0]).map((value) => value * height * left);
  };
  const render = (now: number) => renderer?.draw(camera(), lightFrom(view.yaw), shiftAt(now));

  const wake = () => {
    if (frame === 0 && !isDisposed && isOnScreen && !document.hidden) frame = requestAnimationFrame(tick);
  };
  const tick = (now: number) => {
    frame = 0;
    if (drop && now - drop.start >= DROP_MILLISECONDS) {
      const { onLanded } = drop;
      drop = null;
      onLanded();
    }
    render(now);
    if (drop) wake();
  };

  const resize = () => {
    const { width, height } = size();
    if (width === 0 || height === 0) return;
    const scale = Math.min(window.devicePixelRatio, LONGEST_SIDE / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    wake();
  };
  resize();
  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(container);
  const observer = new IntersectionObserver(([entry]) => {
    isOnScreen = entry?.isIntersecting ?? true;
    wake();
  });
  observer.observe(container);
  document.addEventListener('visibilitychange', wake);

  // 휴대폰에서 다른 앱에 다녀오면 그래픽 메모리를 잃을 수 있다. 돌려받으면 처음부터 다시 올린다
  const handleContextLost = (event: Event) => event.preventDefault();
  const handleContextRestored = () => {
    renderer = createBrickRenderer(canvas);
    for (const name of LAYER_NAMES) renderer?.setLayer(name, layers[name]);
    wake();
  };
  canvas.addEventListener('webglcontextlost', handleContextLost);
  canvas.addEventListener('webglcontextrestored', handleContextRestored);

  const lookListeners = new Set<() => void>();
  const look = (next: View) => {
    view = limitView(next);
    wake();
    lookListeners.forEach((listener) => listener());
  };

  return {
    canDraw: renderer !== null,
    show(name: LayerName, bricks: readonly DrawnBrick[]) {
      if (layers[name].length === 0 && bricks.length === 0) return;
      layers[name] = bricks;
      renderer?.setLayer(name, bricks);
      wake();
    },
    /** live 에 있는 것을 조금 위에서 내려앉힌다. 다 앉으면 알려 준다 */
    land(facing: number, onLanded: () => void) {
      if (isCalm || !renderer) {
        onLanded();
        return;
      }
      drop?.onLanded();
      drop = { start: performance.now(), facing, onLanded };
      wake();
    },
    /** 모두 보이게 물러난다. 각도를 주지 않으면 처음 각도다 */
    fit(bounds: Box, angle: Pick<View, 'yaw' | 'pitch'> = { yaw: START_YAW, pitch: START_PITCH }) {
      look(viewOf(bounds, aspect(), angle));
    },
    getAngle: (): Pick<View, 'yaw' | 'pitch'> => ({ yaw: view.yaw, pitch: view.pitch }),
    /** 지금 보이는 그림에서 쓰는 Projector. 단위는 CSS px 다 */
    projector(): Projector {
      const { width, height } = size();
      return projectorOf(camera(), width, height);
    },
    /** 보는 각도나 거리가 바뀔 때마다 부른다 */
    onLook(listener: () => void): () => void {
      lookListeners.add(listener);
      return () => lookListeners.delete(listener);
    },
    orbit(x: number, y: number) {
      look({ ...view, yaw: view.yaw - x * RADIANS_PER_PIXEL, pitch: view.pitch + y * RADIANS_PER_PIXEL });
    },
    pan(x: number, y: number) {
      const { height } = size();
      look(panView(view, x / height, y / height));
    },
    zoom(scale: number) {
      look({ ...view, distance: view.distance / scale });
    },
    rayAt(clientX: number, clientY: number): Ray {
      const { left, top, width, height } = size();
      return camera().rayAt(((clientX - left) / width) * 2 - 1, 1 - ((clientY - top) / height) * 2);
    },
    isInside(clientX: number, clientY: number): boolean {
      const { left, top, right, bottom } = size();
      return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
    },
    /** 정한 크기로 한 장 그려서 준다. 화면에 보이던 크기와 각도는 그대로다 */
    takePicture(width: number, height: number, bounds: Box, angle: Pick<View, 'yaw' | 'pitch'>): HTMLCanvasElement {
      if (!renderer || renderer.isLost()) throw new Error('그래픽 메모리를 잃어서 그릴 수 없다');
      const before = { view, width: canvas.width, height: canvas.height };
      Object.assign(canvas, { width, height });
      view = viewOf(bounds, width / height, angle);
      render(0);
      const picture = Object.assign(document.createElement('canvas'), { width, height });
      picture.getContext('2d')?.drawImage(canvas, 0, 0);
      view = before.view;
      Object.assign(canvas, { width: before.width, height: before.height });
      wake();
      return picture;
    },
    dispose() {
      isDisposed = true;
      lookListeners.clear();
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      observer.disconnect();
      document.removeEventListener('visibilitychange', wake);
      canvas.removeEventListener('webglcontextlost', handleContextLost);
      canvas.removeEventListener('webglcontextrestored', handleContextRestored);
      renderer?.dispose();
      canvas.remove();
    },
  };
}
