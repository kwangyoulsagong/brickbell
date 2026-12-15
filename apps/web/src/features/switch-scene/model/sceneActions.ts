import {
  addAssembly,
  countScene,
  deleteAssembly,
  isPlaced,
  MAIN_SCENE,
  renameScene,
  type BuildStore,
  type Scene,
} from '@/entities/brick';

export const SCENE_MESSAGES = {
  removeWhereAttachedFirst: '끼운 곳에서 먼저 빼 주세요',
} as const;

export interface SceneChip {
  id: number;
  name: string;
  /** 끼운 덩어리 안까지 센 브릭 수 */
  count: number;
}

export function listSceneChips(scenes: readonly Scene[]): SceneChip[] {
  const counted = new Map<number, number>();
  return scenes.map(({ id, name }) => ({ id, name, count: countScene(scenes, id, counted) }));
}

/** 빈 덩어리를 만들고 그 장면으로 간다 */
export function addAssemblyScene(store: BuildStore) {
  const { scenes, id } = addAssembly(store.getState().scenes);
  store.commit(scenes, { sceneId: id, step: 0 });
}

export function renameAssembly(store: BuildStore, id: number, name: string) {
  store.commit(renameScene(store.getState().scenes, id, name));
}

/** 끼운 곳이 있으면 지우지 않고 그 까닭을 준다 */
export function deleteAssemblyScene(store: BuildStore, id: number): string {
  const { scenes } = store.getState();
  if (isPlaced(scenes, id)) return SCENE_MESSAGES.removeWhereAttachedFirst;
  store.commit(deleteAssembly(scenes, id), { sceneId: MAIN_SCENE, step: Infinity });
  return '';
}
