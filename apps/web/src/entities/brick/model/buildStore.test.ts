import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addAssembly, addBrick, cutStep, MAIN_SCENE } from './build';
import { createBuildStore, type BuildStorage } from './buildStore';
import { readBuild, writeBuild } from './savedBuild';
import type { SceneBrick } from './types';

const brickOf = (key: number, step = 0): SceneBrick => ({
  key,
  part: '3001',
  color: '4',
  at: [0, 280, 0],
  turn: 0,
  step,
});

function fakeStorage(start: string | null = null) {
  const shelf = { value: start, fails: false };
  const storage: BuildStorage = {
    read: () => Promise.resolve(shelf.value),
    write(value) {
      if (shelf.fails) return Promise.reject(new Error('꽉 찼다'));
      shelf.value = value;
      return Promise.resolve();
    },
  };
  return { shelf, storage };
}

describe('createBuildStore', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('처음에는 본체 하나에 바닥판 하나만 있다', async () => {
    const store = createBuildStore(fakeStorage().storage);
    await store.load();

    const [main] = store.getState().scenes;

    expect(main?.bricks.map(({ part }) => part)).toEqual(['3867']);
    expect(store.getState().total).toBe(1);
  });

  it('되돌리면 그 일을 한 장면으로 돌아간다', async () => {
    const store = createBuildStore(fakeStorage().storage);
    await store.load();
    const { scenes, id } = addAssembly(store.getState().scenes);
    store.commit(scenes, { sceneId: id, step: 0 });
    store.commit(addBrick(store.getState().scenes, id, brickOf(store.newKey())));
    store.openScene(MAIN_SCENE);

    store.undo();

    expect(store.getState().sceneId).toBe(id);
    expect(store.getState().scenes.find((scene) => scene.id === id)?.bricks).toHaveLength(0);
  });

  it('단계를 옮긴 것은 되돌리기에 남지 않는다', async () => {
    const store = createBuildStore(fakeStorage().storage);
    await store.load();
    store.commit(cutStep(store.getState().scenes, MAIN_SCENE), { step: 1 });

    store.goToStep(0);
    store.undo();

    expect(store.getState().scenes[0]?.sections[0]?.steps).toBe(1);
    expect(store.getState().canUndo).toBe(false);
  });

  it('새로 시작한 것도 되돌린다', async () => {
    const store = createBuildStore(fakeStorage().storage);
    await store.load();
    store.commit(addAssembly(store.getState().scenes).scenes);
    store.startOver();
    expect(store.getState().scenes).toHaveLength(1);

    store.undo();

    expect(store.getState().scenes).toHaveLength(2);
  });

  it('손을 떼고 0.4초 뒤에 저장하고, 다시 열면 그대로다', async () => {
    const { shelf, storage } = fakeStorage();
    const store = createBuildStore(storage);
    await store.load();
    store.commit(addBrick(store.getState().scenes, MAIN_SCENE, brickOf(store.newKey())));
    store.pickColor('1');
    expect(shelf.value).toBeNull();
    await vi.advanceTimersByTimeAsync(400);

    const reopened = createBuildStore(storage);
    await reopened.load();

    expect(reopened.getState().total).toBe(2);
    expect(reopened.getState().color).toBe('1');
    expect(reopened.getState().canUndo).toBe(false);
  });

  it('저장하지 못하면 알려 준다', async () => {
    const { shelf, storage } = fakeStorage();
    const store = createBuildStore(storage);
    await store.load();
    shelf.fails = true;
    store.commit(addBrick(store.getState().scenes, MAIN_SCENE, brickOf(store.newKey())));
    await vi.advanceTimersByTimeAsync(400);

    expect(store.getState().isSaved).toBe(false);
    expect(store.getState().total).toBe(2);
  });

  it('BB-7 에서 저장한 것은 본체 하나, 단계 하나로 연다', async () => {
    const old = JSON.stringify({
      bricks: [
        ['3867', '2', 0, 40, 0, 0],
        ['3001', '4', 0, 280, 0, 0],
      ],
      color: '4',
    });
    const store = createBuildStore(fakeStorage(old).storage);
    await store.load();

    const [main] = store.getState().scenes;

    expect(main?.bricks.map(({ part, step }) => [part, step])).toEqual([
      ['3867', 0],
      ['3001', 0],
    ]);
    expect(main?.sections).toEqual([{ name: '1부', steps: 1 }]);
  });
});

describe('readBuild', () => {
  it('모르는 부품과 깨진 줄만 버린다', () => {
    const text = JSON.stringify({
      version: 2,
      scenes: [
        {
          id: 0,
          name: '본체',
          sections: [['1부', 2]],
          bricks: [
            ['3001', '4', 0, 280, 0, 0, 1],
            ['없는것', '4', 0, 0, 0, 0, 0],
            ['3001', '4', 0.5, 0, 0, 0, 0],
            null,
          ],
        },
      ],
      color: '없는색',
    });

    expect(readBuild(text).scenes[0]?.bricks).toEqual([
      { part: '3001', color: '4', at: [0, 280, 0], turn: 0, step: 1 },
    ]);
    expect(readBuild(text).color).toBe('4');
  });

  it('없는 덩어리와 자기를 넣은 덩어리는 버린다', () => {
    const scene = (id: number, parts: string[]) => ({
      id,
      name: `덩어리 ${id}`,
      sections: [['1부', 1]],
      bricks: parts.map((part) => [part, '4', 0, 0, 0, 0, 0]),
    });
    const text = JSON.stringify({
      version: 2,
      scenes: [scene(0, ['@1', '@9']), scene(1, ['3001', '@2']), scene(2, ['3001', '@1'])],
      color: '4',
    });

    const parts = readBuild(text).scenes.map(({ bricks }) => bricks.map(({ part }) => part));

    expect(parts[0]).toEqual(['@1']);
    expect(parts[1]?.filter((part) => part.startsWith('@')).length ?? 0).toBeLessThanOrEqual(1);
    expect(parts[1]?.includes('@2') && parts[2]?.includes('@1')).toBe(false);
  });

  it('알아볼 수 없으면 처음 모습이다', () => {
    expect(readBuild('{').scenes[0]?.bricks).toHaveLength(1);
    expect(readBuild('[]').scenes[0]?.bricks).toHaveLength(1);
  });

  it('브릭 하나가 45자 안쪽이다', () => {
    const scene = { id: 0, name: '본체', sections: [{ name: '1부', steps: 1 }] };
    const one = writeBuild({
      scenes: [
        { ...scene, bricks: [{ part: '3176c01-f1', color: '1050', at: [-9600, -1280, -9600], turn: 0, step: 12 }] },
      ],
      color: '4',
    });
    const none = writeBuild({ scenes: [{ ...scene, bricks: [] }], color: '4' });

    expect(one.length - none.length).toBeLessThanOrEqual(45);
  });
});
