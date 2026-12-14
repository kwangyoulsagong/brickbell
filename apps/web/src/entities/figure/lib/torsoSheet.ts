import type { FigureOperation } from '../model/types';
import { drawOperation, fillPaper, PAD_HEIGHT, PAD_WIDTH } from './torsoDrawing';

export type TorsoSheet = ReturnType<typeof createTorsoSheet>;

/**
 * 그리는 칸과 3D 피겨가 같이 보는 종이 한 장.
 * 끝난 선은 그림 한 장으로 모아 두고 그리는 중인 선만 새로 그린다. 선이 늘어도 느려지지 않는다.
 */
export function createTorsoSheet() {
  const listeners = new Set<() => void>();
  let canvas: HTMLCanvasElement | null = null;
  let baked: readonly FigureOperation[] = [];
  let draft: FigureOperation | null = null;

  const notify = () => listeners.forEach((listener) => listener());

  const bake = (operations: readonly FigureOperation[]) => {
    canvas ??= Object.assign(document.createElement('canvas'), { width: PAD_WIDTH, height: PAD_HEIGHT });
    const context = canvas.getContext('2d');
    if (!context) return;
    const isContinued = baked.length > 0 && baked.every((operation, index) => operation === operations[index]);
    if (!isContinued) fillPaper(context);
    operations.slice(isContinued ? baked.length : 0).forEach((operation) => drawOperation(context, operation));
    baked = operations;
  };

  return {
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    setOperations(operations: readonly FigureOperation[]) {
      bake(operations);
      notify();
    },
    setDraft(next: FigureOperation | null) {
      draft = next;
      notify();
    },
    /** 글꼴을 늦게 받으면 글자를 다시 그려야 한다 */
    redraw() {
      const operations = baked;
      baked = [];
      bake(operations);
      notify();
    },
    paint(context: CanvasRenderingContext2D) {
      if (canvas) context.drawImage(canvas, 0, 0);
      else fillPaper(context);
      if (draft) drawOperation(context, draft);
    },
  };
}
