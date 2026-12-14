import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { OPERATION_LIMIT, readDesign } from './design';
import { createDesignStore } from './designStore';
import { FIGURE_PARTS } from './parts';
import type { FigureOperation, PartKind } from './types';

const STROKE: FigureOperation = { type: 'stroke', color: '#1e5aa8', width: 26, isMirrored: false, points: [[1, 2]] };
const idOf = (kind: PartKind) => FIGURE_PARTS.find((part) => part.kind === kind)?.id ?? '';

let saved: Map<string, string>;
let setItem: ReturnType<typeof vi.fn>;

beforeEach(() => {
  vi.useFakeTimers();
  saved = new Map();
  setItem = vi.fn((key: string, value: string) => void saved.set(key, value));
  vi.stubGlobal('localStorage', { getItem: (key: string) => saved.get(key) ?? null, setItem });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('designStore', () => {
  it('손을 뗄 때마다가 아니라 0.4초 쉬었을 때 한 번만 저장한다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.addOperation(STROKE);
    store.addOperation(STROKE);
    expect(setItem).not.toHaveBeenCalled();

    vi.advanceTimersByTime(400);
    expect(setItem).toHaveBeenCalledTimes(1);
  });

  it('다시 열면 그리던 것과 고른 것이 그대로다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.addOperation(STROKE);
    store.togglePart(idOf('hair'));
    store.flush();

    const reopened = createDesignStore('퇴근한 우주인').getState();
    expect(reopened.operations).toEqual([STROKE]);
    expect(reopened.picks.parts.head).toBe(idOf('hair'));
  });

  it('되돌리기는 마지막 하나만 되돌리고, 그린 것과 고른 것을 가리지 않는다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.addOperation(STROKE);
    store.addOperation(STROKE);
    store.togglePart(idOf('hair'));

    store.undo();
    expect(store.getState().picks.parts.head).toBeNull();
    expect(store.getState().operations).toHaveLength(2);
    store.undo();
    expect(store.getState().operations).toHaveLength(1);
  });

  it('되돌린 것을 다시 하고, 새로 그리면 다시 할 것이 없어진다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.addOperation(STROKE);
    store.clearOperations();
    store.undo();
    expect(store.getState().operations).toHaveLength(1);
    store.redo();
    expect(store.getState().operations).toHaveLength(0);

    store.undo();
    store.addOperation(STROKE);
    expect(store.getState().canRedo).toBe(false);
  });

  it('아무거나 입혀도 목록에 있는 부품만 나오고 한 번에 되돌아간다', () => {
    const store = createDesignStore('퇴근한 우주인');
    const before = store.getState().picks;
    for (const value of [0, 0.3, 0.55, 0.9, 0.999]) {
      store.dressRandomly(() => value);
      const { parts } = store.getState().picks;
      expect(Object.values(parts).every((id) => id === null || FIGURE_PARTS.some((part) => part.id === id))).toBe(true);
      store.undo();
    }
    expect(store.getState().picks).toEqual(before);
  });

  it('모자를 쓰면 머리카락이 벗겨지고, 같은 것을 다시 고르면 벗는다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.togglePart(idOf('hair'));
    store.togglePart(idOf('headwear'));
    expect(store.getState().picks.parts.head).toBe(idOf('headwear'));

    store.togglePart(idOf('headwear'));
    expect(store.getState().picks.parts.head).toBeNull();
  });

  it('신발과 다리 모양, 날개 팔과 손에 드는 것은 나중에 고른 쪽만 남는다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.togglePart(idOf('feet'));
    store.togglePart(idOf('legs'));
    expect(store.getState().picks.parts.feet).toBeNull();

    const wings = FIGURE_PARTS.find((part) => part.covers?.includes('handLeft'))?.id ?? '';
    store.togglePart(idOf('handheld'));
    store.togglePart(wings);
    expect(store.getState().picks.parts.hand).toBeNull();
    store.togglePart(idOf('handheld'));
    expect(store.getState().picks.parts.arms).toBeNull();
  });

  it('300개를 넘으면 더 그리지 않는다', () => {
    const store = createDesignStore('퇴근한 우주인');
    const results = Array.from({ length: OPERATION_LIMIT + 1 }, () => store.addOperation(STROKE));

    expect(results.at(-1)).toBe(false);
    expect(store.getState().operations).toHaveLength(OPERATION_LIMIT);
  });

  it('다시 뽑은 주제는 하루가 지나면 오늘의 주제로 돌아간다', () => {
    const store = createDesignStore('퇴근한 우주인');
    store.rollTheme(() => 0);
    const rolled = store.getState().theme;
    store.flush();

    expect(rolled).not.toBe('퇴근한 우주인');
    expect(createDesignStore('퇴근한 우주인').getState().theme).toBe(rolled);
    expect(createDesignStore('주말 등산왕').getState().theme).toBe('주말 등산왕');
  });

  it('저장하지 못해도 그리기는 되고, 저장하지 못했다고 알린다', () => {
    setItem.mockImplementation(() => {
      throw new Error('QuotaExceededError');
    });
    const store = createDesignStore('퇴근한 우주인');
    store.addOperation(STROKE);
    store.flush();

    expect(store.getState().isSaved).toBe(false);
    expect(store.getState().operations).toHaveLength(1);
  });
});

describe('readDesign', () => {
  it('목록에서 내린 부품은 저장된 피겨에서도 사라진다', () => {
    const text = JSON.stringify({ operations: [], picks: { parts: { head: '30368', hand: idOf('handheld') } } });

    expect(readDesign(text).picks.parts).toMatchObject({ head: null, neck: null, hand: idOf('handheld') });
  });

  it('깨진 저장은 버리고 읽을 수 있는 선만 되살린다', () => {
    expect(readDesign('{"operations":').operations).toEqual([]);
    expect(readDesign(JSON.stringify({ operations: [STROKE, { type: 'stroke' }, null] })).operations).toEqual([STROKE]);
  });
});
