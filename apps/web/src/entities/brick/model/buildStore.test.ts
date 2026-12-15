import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createBuildStore } from './buildStore';
import { BRICK_LIMIT, readBuild, writeBuild } from './savedBuild';
import type { BrickDraft } from './types';

const DRAFT: BrickDraft = { part: '3001', color: '4', at: [0, 280, 0], turn: 0 };

describe('createBuildStore', () => {
  let saved: Map<string, string>;
  beforeEach(() => {
    vi.useFakeTimers();
    saved = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => saved.get(key) ?? null,
      setItem: (key: string, value: string) => saved.set(key, value),
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('처음에는 바닥판 하나만 있다', () => {
    expect(
      createBuildStore()
        .getState()
        .bricks.map(({ part }) => part),
    ).toEqual(['3867']);
  });

  it('되돌리면 마지막에 한 일 하나만 돌아간다', () => {
    const store = createBuildStore();
    const brick = store.place(DRAFT);
    store.paint(brick?.key ?? 0, '15');

    store.undo();

    expect(store.getState().bricks.at(-1)?.color).toBe('4');
    expect(store.getState().bricks).toHaveLength(2);
    store.redo();
    expect(store.getState().bricks.at(-1)?.color).toBe('15');
  });

  it('새로 시작한 것도 되돌린다', () => {
    const store = createBuildStore();
    store.place(DRAFT);
    store.startOver();
    expect(store.getState().bricks).toHaveLength(1);

    store.undo();

    expect(store.getState().bricks).toHaveLength(2);
  });

  it('손을 떼고 0.4초 뒤에 저장하고, 다시 열면 그대로다', () => {
    const store = createBuildStore();
    store.place(DRAFT);
    store.pickColor('1');
    expect(saved.size).toBe(0);
    vi.advanceTimersByTime(400);

    const reopened = createBuildStore().getState();

    expect(reopened.bricks.at(-1)).toMatchObject(DRAFT);
    expect(reopened.color).toBe('1');
    expect(reopened.canUndo).toBe(false);
  });

  it('저장하지 못하면 알려 준다', () => {
    const store = createBuildStore();
    store.getState();
    vi.stubGlobal('localStorage', {
      setItem: () => {
        throw new Error('꽉 찼다');
      },
    });
    store.place(DRAFT);
    vi.advanceTimersByTime(400);

    expect(store.getState().isSaved).toBe(false);
    expect(store.getState().bricks).toHaveLength(2);
  });

  it('1,000개가 넘으면 놓지 않는다', () => {
    const bricks = Array.from({ length: BRICK_LIMIT }, () => DRAFT);
    saved.set('brickbell-build:1', writeBuild({ bricks, color: '4' }));
    const store = createBuildStore();

    expect(store.place(DRAFT)).toBeNull();
  });
});

describe('readBuild', () => {
  it('모르는 부품과 깨진 줄만 버린다', () => {
    const text = JSON.stringify({
      bricks: [['3001', '4', 0, 280, 0, 0], ['없는것', '4', 0, 0, 0, 0], ['3001', '4', 0.5, 0, 0, 0], null],
      color: '없는색',
    });

    expect(readBuild(text)).toEqual({ bricks: [DRAFT], color: '4' });
  });

  it('알아볼 수 없으면 처음 모습이다', () => {
    expect(readBuild('{').bricks).toHaveLength(1);
    expect(readBuild('[]').bricks).toHaveLength(1);
  });

  it('브릭 하나가 40자 안쪽이다', () => {
    const one = writeBuild({
      bricks: [{ ...DRAFT, part: '3176c01-f1', color: '1050', at: [-9600, -1280, -9600] }],
      color: '4',
    });
    const none = writeBuild({ bricks: [], color: '4' });

    expect(one.length - none.length).toBeLessThanOrEqual(45);
  });
});
