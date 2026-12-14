import { EMPTY_DESIGN, OPERATION_LIMIT, readDesign, type FigureDesign, type FigurePicks } from './design';
import { findPart } from './parts';
import { randomPicks } from './randomPicks';
import { FIGURE_THEMES } from './themes';
import { SLOT_OF_KIND, type FigureOperation, type PartKind, type PartSlot } from './types';

/** 저장 모양이 바뀌면 숫자를 올린다. 옛 저장은 읽지 않는다 */
const STORAGE_KEY = 'brickbell-figure:1';
const SAVE_DELAY_MILLISECONDS = 400;
const HISTORY_LIMIT = 100;

export interface DesignState extends FigureDesign {
  theme: string;
  /** 비공개 창이나 공간 부족으로 저장하지 못했을 때 false */
  isSaved: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

/** 되돌릴 수 있는 것. 주제는 되돌리지 않는다 */
type Snapshot = Pick<FigureDesign, 'operations' | 'picks'>;

export type DesignStore = ReturnType<typeof createDesignStore>;

/** 같이 쓰면 겹치거나 허공에 뜨는 자리. 나중에 고른 쪽을 남긴다 */
function clashingSlots(slot: PartSlot, parts: FigurePicks['parts']): PartSlot[] {
  const hidesHoldingHand = findPart(parts.arms)?.covers?.includes('handLeft') ?? false;
  if (slot === 'legs') return ['feet'];
  if (slot === 'feet') return ['legs'];
  if (slot === 'arms' && hidesHoldingHand) return ['hand'];
  if (slot === 'hand' && hidesHoldingHand) return ['arms'];
  return [];
}

export function createDesignStore(todaysTheme: string) {
  const listeners = new Set<() => void>();
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let past: Snapshot[] = [];
  let future: Snapshot[] = [];

  const toState = (design: FigureDesign, isSaved = true): DesignState => ({
    operations: design.operations,
    picks: design.picks,
    rolled: design.rolled,
    theme: design.rolled?.replaced === todaysTheme ? design.rolled.theme : todaysTheme,
    isSaved,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  });
  const serverState = toState(EMPTY_DESIGN);
  let state: DesignState | null = null;

  const load = (): DesignState => {
    try {
      return toState(readDesign(localStorage.getItem(STORAGE_KEY)));
    } catch {
      // 저장소를 막아 둔 브라우저다. 그리기는 그대로 된다
      return toState(EMPTY_DESIGN, false);
    }
  };
  const getState = () => (state ??= load());

  const show = (next: DesignState) => {
    state = next;
    listeners.forEach((listener) => listener());
  };

  const save = () => {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    const { operations, picks, rolled, isSaved } = getState();
    let hasSaved = true;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ operations, picks, rolled }));
    } catch {
      hasSaved = false;
    }
    if (hasSaved !== isSaved) show({ ...getState(), isSaved: hasSaved });
  };

  const apply = (changed: Partial<FigureDesign>) => {
    show(toState({ ...getState(), ...changed }, getState().isSaved));
    clearTimeout(saveTimer);
    saveTimer = setTimeout(save, SAVE_DELAY_MILLISECONDS);
  };
  const snapshot = (): Snapshot => ({ operations: getState().operations, picks: getState().picks });
  /** 사람이 한 일이다. 되돌릴 수 있게 남긴다 */
  const change = (changed: Partial<Snapshot>) => {
    past = [...past, snapshot()].slice(-HISTORY_LIMIT);
    future = [];
    apply(changed);
  };
  const changePicks = (changed: Partial<FigurePicks>) => change({ picks: { ...getState().picks, ...changed } });
  const withPart = (slot: PartSlot, id: string | null) => {
    const parts = { ...getState().picks.parts, [slot]: id };
    if (id) clashingSlots(slot, parts).forEach((other) => (parts[other] = null));
    return parts;
  };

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
      future = [...future, snapshot()];
      apply(previous);
    },
    redo() {
      const next = future.at(-1);
      if (!next) return;
      future = future.slice(0, -1);
      past = [...past, snapshot()];
      apply(next);
    },
    /** 더 그릴 수 없으면 false */
    addOperation(operation: FigureOperation): boolean {
      const { operations } = getState();
      if (operations.length >= OPERATION_LIMIT) return false;
      change({ operations: [...operations, operation] });
      return true;
    },
    clearOperations() {
      if (getState().operations.length > 0) change({ operations: [] });
    },
    changePicks,
    /** 같은 부품을 다시 고르면 벗는다 */
    togglePart(id: string) {
      const part = findPart(id);
      if (!part) return;
      const slot = SLOT_OF_KIND[part.kind];
      changePicks({ parts: withPart(slot, getState().picks.parts[slot] === id ? null : id) });
    },
    takeOff(slot: PartSlot) {
      if (getState().picks.parts[slot]) changePicks({ parts: withPart(slot, null) });
    },
    /** 부품을 받지 못했을 때다. 사람이 한 일이 아니라서 되돌리기에 남기지 않는다 */
    restoreParts(parts: FigurePicks['parts']) {
      apply({ picks: { ...getState().picks, parts } });
    },
    paintKind(kind: PartKind, color: string) {
      changePicks({ colors: { ...getState().picks.colors, [kind]: color } });
    },
    dressRandomly(random: () => number = Math.random) {
      change({ picks: randomPicks(getState().picks, random) });
    },
    rollTheme(random: () => number = Math.random) {
      const others = FIGURE_THEMES.filter((theme) => theme !== getState().theme);
      const theme = others[Math.floor(random() * others.length)];
      if (theme) apply({ rolled: { theme, replaced: todaysTheme } });
    },
  };
}
