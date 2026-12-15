import { openKeyValueStore } from '@/shared/lib';
import { countBuild, findScene, lastStep, MAIN_SCENE, removeBricks, type Removal } from './build';
import { FIRST_BUILD, readBuild, writeBuild, type SavedBuild } from './savedBuild';
import type { Scene } from './types';

/** 저장 모양이 바뀌면 숫자를 올린다. 옛 이름의 저장은 옮겨 적고 지우지 않는다 */
const STORAGE_KEY = 'brickbell-build:2';
const OLD_STORAGE_KEY = 'brickbell-build:1';
const DATABASE = 'brickbell';
const TABLE = 'builds';
const SAVE_DELAY_MILLISECONDS = 400;
const HISTORY_LIMIT = 100;

/** 쌓은 것을 어디에 두는지. 테스트는 가짜를 넣는다 */
export interface BuildStorage {
  read: () => Promise<string | null>;
  write: (value: string) => Promise<void>;
}

/**
 * 50,000개면 1.6MB 라 localStorage(보통 5MB)에 여유가 적다. IndexedDB 에 둔다.
 * 처음 열 때 BB-7 이 localStorage 에 적은 것이 있으면 그것을 읽는다. 옮기다 실패해도 잃지 않게 지우지 않는다
 */
function browserStorage(): BuildStorage {
  const table = openKeyValueStore(DATABASE, TABLE);
  return {
    async read() {
      const saved = await table.get(STORAGE_KEY);
      return saved ?? localStorage.getItem(OLD_STORAGE_KEY);
    },
    write: (value) => table.set(STORAGE_KEY, value),
  };
}

/** 지금 보고 있는 곳 */
interface Place {
  sceneId: number;
  step: number;
}

export interface BuildState extends Place {
  scenes: readonly Scene[];
  /** 끼운 덩어리 안까지 센 작품의 브릭 수 */
  total: number;
  /** 다른 섹션을 그리지 않는다. 저장하지 않는다 */
  hidesOthers: boolean;
  /** 마지막에 고른 색. 되돌리지 않는다 */
  color: string;
  /** 저장해 둔 것을 다 읽었다. 그 전에는 쌓기가 쉰다 */
  isLoaded: boolean;
  /** 비공개 창이나 공간 부족으로 저장하지 못했을 때 false */
  isSaved: boolean;
  canUndo: boolean;
  canRedo: boolean;
}

interface Snapshot extends Place {
  scenes: readonly Scene[];
}

export type BuildStore = ReturnType<typeof createBuildStore>;

export function createBuildStore(storage?: BuildStorage) {
  const listeners = new Set<() => void>();
  let saveTimer: ReturnType<typeof setTimeout> | undefined;
  let past: Snapshot[] = [];
  let future: Snapshot[] = [];
  let nextKey = 1;
  let shelf: BuildStorage | null = storage ?? null;
  const shelfOf = () => (shelf ??= browserStorage());

  const withKeys = (saved: SavedBuild): Scene[] =>
    saved.scenes.map((scene) => ({ ...scene, bricks: scene.bricks.map((brick) => ({ ...brick, key: nextKey++ })) }));

  const fitPlace = (scenes: readonly Scene[], { sceneId, step }: Place): Place => {
    const scene = findScene(scenes, sceneId) ?? findScene(scenes, MAIN_SCENE);
    if (!scene) return { sceneId: MAIN_SCENE, step: 0 };
    return { sceneId: scene.id, step: Math.max(0, Math.min(step, lastStep(scene))) };
  };

  const serverState: BuildState = {
    scenes: [],
    sceneId: MAIN_SCENE,
    step: 0,
    total: 0,
    hidesOthers: false,
    color: FIRST_BUILD.color,
    isLoaded: false,
    isSaved: true,
    canUndo: false,
    canRedo: false,
  };
  let state = serverState;

  const show = (changed: Partial<BuildState>) => {
    const scenes = changed.scenes ?? state.scenes;
    const total = changed.scenes ? countBuild(scenes) : state.total;
    state = { ...state, ...changed, total, canUndo: past.length > 0, canRedo: future.length > 0 };
    listeners.forEach((listener) => listener());
  };

  const save = async () => {
    clearTimeout(saveTimer);
    saveTimer = undefined;
    const { scenes, color } = state;
    let hasSaved = true;
    try {
      await shelfOf().write(writeBuild({ scenes, color }));
    } catch {
      hasSaved = false;
    }
    if (hasSaved !== state.isSaved) show({ isSaved: hasSaved });
  };
  const saveLater = () => {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => void save(), SAVE_DELAY_MILLISECONDS);
  };

  const snapshot = (): Snapshot => ({ scenes: state.scenes, sceneId: state.sceneId, step: state.step });
  const restore = ({ scenes, ...place }: Snapshot) => {
    show({ scenes, ...fitPlace(scenes, place) });
    saveLater();
  };

  /** 사람이 한 일이다. 되돌릴 수 있게 지금 보던 곳과 같이 남긴다. place 를 주면 그리로 간다 */
  const commit = (scenes: readonly Scene[], place?: Partial<Place>) => {
    past = [...past, snapshot()].slice(-HISTORY_LIMIT);
    future = [];
    show({
      scenes,
      ...fitPlace(scenes, { sceneId: place?.sceneId ?? state.sceneId, step: place?.step ?? state.step }),
    });
    saveLater();
  };

  let loading: Promise<void> | null = null;
  const readSaved = async () => {
    let saved = FIRST_BUILD;
    let canSave = true;
    try {
      saved = readBuild(await shelfOf().read());
    } catch {
      canSave = false;
    }
    const scenes = withKeys(saved);
    show({
      scenes,
      color: saved.color,
      isLoaded: true,
      isSaved: canSave,
      ...fitPlace(scenes, { sceneId: 0, step: Infinity }),
    });
  };

  return {
    getState: () => state,
    getServerState: () => serverState,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    /** 저장해 둔 것을 읽는다. 저장소를 막아 둔 브라우저면 새로 시작하고 저장하지 못한다고 알린다 */
    load() {
      // 개발 모드는 effect 를 두 번 부른다. 두 번 읽으면 브릭 번호가 두 벌이 된다
      loading ??= readSaved();
      return loading;
    },
    /** 기다리던 저장이 있으면 지금 한다. 화면을 떠날 때 부른다 */
    flush() {
      if (saveTimer !== undefined) void save();
    },
    newKey: () => nextKey++,
    commit,
    /** 되돌리면 그 일을 했던 장면과 단계로 간다. 보이지 않는 곳이 말없이 바뀌지 않게 한다 */
    undo() {
      const previous = past.at(-1);
      if (!previous) return;
      past = past.slice(0, -1);
      future = [...future, snapshot()];
      restore(previous);
    },
    redo() {
      const next = future.at(-1);
      if (!next) return;
      future = future.slice(0, -1);
      past = [...past, snapshot()];
      restore(next);
    },
    /** 장면을 바꾸면 그 장면의 마지막 단계로 간다. 되돌리기에 남기지 않는다 */
    openScene(sceneId: number) {
      show(fitPlace(state.scenes, { sceneId, step: Infinity }));
    },
    goToStep(step: number) {
      show(fitPlace(state.scenes, { sceneId: state.sceneId, step }));
    },
    setHidesOthers: (hidesOthers: boolean) => show({ hidesOthers }),
    /** 저장해 둔 것 중 이제 놓을 수 없는 것을 뺀다. 사람이 한 일이 아니라서 되돌리기에 남기지 않는다 */
    discard(removal: Removal) {
      if ([...removal.values()].every((keys) => keys.length === 0)) return;
      show({ scenes: removeBricks(state.scenes, removal) });
      saveLater();
    },
    /** 덩어리까지 모두 처음 모습으로. 되돌릴 수 있다 */
    startOver() {
      commit(withKeys(FIRST_BUILD), { sceneId: MAIN_SCENE, step: Infinity });
    },
    pickColor(color: string) {
      show({ color });
      saveLater();
    },
  };
}
