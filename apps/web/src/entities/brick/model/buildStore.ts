import { BRICK_LIMIT, FIRST_BUILD, readBuild, writeBuild, type SavedBuild } from './savedBuild';
import type { Brick, BrickDraft } from './types';

/** 저장 모양이 바뀌면 숫자를 올린다. 옛 저장은 읽지 않는다 */
const STORAGE_KEY = 'brickbell-build:1';
const SAVE_DELAY_MILLISECONDS = 400;
const HISTORY_LIMIT = 100;

export interface BuildState {
  bricks: readonly Brick[];
  /** 마지막에 고른 색. 되돌리지 않는다 */
  color: string;
  /** 비공개 창이나 공간 부족으로 저장하지 못했을 때 false */
  isSaved: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

export type BuildStore = ReturnType<typeof createBuildStore>;

export function createBuildStore() {
  const listeners = new Set<() => void>();
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let past: (readonly Brick[])[] = [];
  let future: (readonly Brick[])[] = [];
  let nextKey = 1;

  const withKeys = (drafts: readonly BrickDraft[]): Brick[] => drafts.map((draft) => ({ ...draft, key: nextKey++ }));
  const toState = (bricks: readonly Brick[], color: string, isSaved: boolean): BuildState => ({
    bricks,
    color,
    isSaved,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  });
  const serverState = toState([], FIRST_BUILD.color, true);
  let state: BuildState | null = null;

  const load = (): BuildState => {
    let saved: SavedBuild = FIRST_BUILD;
    let canSave = true;
    try {
      saved = readBuild(localStorage.getItem(STORAGE_KEY));
    } catch {
      // 저장소를 막아 둔 브라우저다. 쌓기는 그대로 된다
      canSave = false;
    }
    return toState(withKeys(saved.bricks), saved.color, canSave);
  };
  const getState = () => (state ??= load());

  const show = (next: BuildState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    const { bricks, color, isSaved } = getState();
    let hasSaved = true;
    try {
      localStorage.setItem(STORAGE_KEY, writeBuild({ bricks: [...bricks], color }));
    } catch {
      hasSaved = false;
    }
    if (hasSaved !== isSaved) show({ ...getState(), isSaved: hasSaved });
  };

  const apply = (bricks: readonly Brick[], color = getState().color) => {
    show(toState(bricks, color, getState().isSaved));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY_MILLISECONDS);
  };
  /** 사람이 한 일이다. 되돌릴 수 있게 남긴다 */
  const change = (bricks: readonly Brick[]) => {
    past = [...past, getState().bricks].slice(-HISTORY_LIMIT);
    future = [];
    apply(bricks);
  };
  const replace = (key: number, changed: Partial<BrickDraft>) =>
    change(getState().bricks.map((brick) => (brick.key === key ? { ...brick, ...changed } : brick)));

  return {
    getState,
    getServerState: () => serverState,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** 기다리던 저장이 있으면 지금 한다. 화면을 떠날 때 부른다 */
    flush() {
      if (saveTimer !== undefined) save();
    },
    undo() {
      const previous = past.at(-1);
      if (!previous) return;
      past = past.slice(0, -1);
      future = [...future, getState().bricks];
      apply(previous);
    },
    redo() {
      const next = future.at(-1);
      if (!next) return;
      future = future.slice(0, -1);
      past = [...past, getState().bricks];
      apply(next);
    },
    /** 더 놓을 수 없으면 null */
    place(draft: BrickDraft): Brick | null {
      const { bricks } = getState();
      if (bricks.length >= BRICK_LIMIT) return null;
      const brick = { ...draft, key: nextKey++ };
      change([...bricks, brick]);
      return brick;
    },
    move: (key: number, { at, turn }: Pick<BrickDraft, 'at' | 'turn'>) => replace(key, { at, turn }),
    paint: (key: number, color: string) => replace(key, { color }),
    remove(keys: readonly number[]) {
      const removed = new Set(keys);
      change(getState().bricks.filter(({ key }) => !removed.has(key)));
    },
    /** 저장해 둔 것 중 이제 놓을 수 없는 것을 뺀다. 사람이 한 일이 아니라서 되돌리기에 남기지 않는다 */
    discard(keys: readonly number[]) {
      const removed = new Set(keys);
      if (removed.size > 0) apply(getState().bricks.filter(({ key }) => !removed.has(key)));
    },
    pickColor: (color: string) => apply(getState().bricks, color),
    startOver: () => change(withKeys(FIRST_BUILD.bricks)),
  };
}
