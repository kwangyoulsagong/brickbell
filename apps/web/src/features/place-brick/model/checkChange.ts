import {
  countRemoval,
  isEmptyRemoval,
  isPlaced,
  removeBricks,
  type Removal,
  type Scene,
  type SceneWorlds,
} from '@/entities/brick';

/** 매달린 것을 빼면 그 장면의 모양이 또 바뀐다. 끼운 깊이보다 많이 돌 일은 없다 */
const MOST_ROUNDS = 8;

export type Verdict =
  | { kind: 'commit'; scenes: readonly Scene[] }
  /** 다른 장면의 브릭이 같이 빠진다. 사람에게 먼저 묻는다 */
  | { kind: 'ask'; scenes: readonly Scene[]; count: number }
  /** 고친 덩어리가 끼운 곳에서 겹친다 */
  | { kind: 'refuse' };

const merge = (a: Removal, b: Removal): Removal => {
  const merged = new Map(a);
  for (const [id, keys] of b) merged.set(id, [...(merged.get(id) ?? []), ...keys]);
  return merged;
};

/**
 * 덩어리 장면을 고칠 때, 그 덩어리를 끼운 모든 곳을 다시 본다.
 * 겹치는 곳이 하나라도 있으면 하지 않는다. 매달릴 데가 없어지는 브릭이 있으면 같이 뺄지 묻는다
 */
export function checkChange(
  worlds: SceneWorlds,
  current: readonly Scene[],
  next: readonly Scene[],
  edited: number,
): Verdict {
  if (!isPlaced(current, edited)) return { kind: 'commit', scenes: next };
  let candidate = next;
  let falling: Removal = new Map();
  for (let round = 0; round < MOST_ROUNDS; round++) {
    const { overlapping, hanging } = worlds.trial(candidate, current, edited);
    if (!isEmptyRemoval(overlapping)) return { kind: 'refuse' };
    if (isEmptyRemoval(hanging)) break;
    falling = merge(falling, hanging);
    candidate = removeBricks(candidate, hanging);
  }
  const count = countRemoval(falling);
  return count > 0 ? { kind: 'ask', scenes: candidate, count } : { kind: 'commit', scenes: candidate };
}
