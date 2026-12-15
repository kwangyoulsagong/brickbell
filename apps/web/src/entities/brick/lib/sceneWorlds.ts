import { assemblyIdOf, innerFirst, MAIN_SCENE, type Removal } from '../model/build';
import { isBaseplate } from '../model/parts';
import type { Brick, Scene, SceneBrick } from '../model/types';
import { expandAssembly, isAssemblyShape, makeAssemblyShape, type AssemblyShape } from './assembly';
import type { BrickShape, ConnectorShape } from './brickFile';
import { createWorld, type BuildWorld } from './buildWorld';
import { solidOf } from './solid';

/** 한 번 해 보고 되돌린 결과. 장면 번호마다 브릭 번호 */
export interface Trial {
  /** 고친 덩어리가 끼운 곳에서 다른 브릭과 겹친 것 */
  overlapping: Removal;
  /** 고친 덩어리 때문에 끼운 곳에서 매달릴 데가 없어진 것 */
  hanging: Removal;
}

const countOf = (removal: Removal) => [...removal.values()].reduce((sum, keys) => sum + keys.length, 0);
export const isEmptyRemoval = (removal: Removal) => countOf(removal) === 0;
export { countOf as countRemoval };

export type SceneWorlds = ReturnType<typeof createSceneWorlds>;

/**
 * 장면마다 월드를 하나씩 둔다. 덩어리의 모양은 덩어리가 바뀔 때만 다시 만들고,
 * 그 덩어리를 끼운 곳은 그 브릭만 빼고 다시 넣는다. 장면 전체를 다시 쌓지 않는다
 */
export function createSceneWorlds(parts: ReadonlyMap<string, BrickShape>, isClear: (color: string) => boolean) {
  const worlds = new Map<number, BuildWorld>();
  const assemblies = new Map<number, AssemblyShape | null>();

  const shapeOf = (part: string): ConnectorShape | undefined => {
    const id = assemblyIdOf(part);
    return id === null ? parts.get(part) : (assemblies.get(id) ?? undefined);
  };

  const worldOf = (id: number): BuildWorld => {
    const known = worlds.get(id);
    if (known) return known;
    const created = createWorld({ hasFloor: id === MAIN_SCENE });
    worlds.set(id, created);
    return created;
  };

  /** 바뀐 브릭만 다시 넣는다. 넣지 못한 브릭 번호와, 무언가 바뀌었는지를 준다 */
  const syncScene = (world: BuildWorld, bricks: readonly SceneBrick[]) => {
    const keys = new Set(bricks.map(({ key }) => key));
    let hasChanged = false;
    for (const key of [...world.solids.keys()]) {
      if (keys.has(key)) continue;
      world.remove(key);
      hasChanged = true;
    }
    const rejected: number[] = [];
    for (const brick of bricks) {
      const shape = shapeOf(brick.part);
      const known = world.solids.get(brick.key);
      if (known && known.brick === brick && known.shape === shape) continue;
      if (known) world.remove(brick.key);
      hasChanged = true;
      const isGround = world.hasFloor && isBaseplate(brick.part);
      if (!shape || !world.add(solidOf<Brick>(brick, shape, isGround))) rejected.push(brick.key);
    }
    return { rejected, hasChanged };
  };

  /** 쌓은 것과 월드를 맞춘다. 안쪽 덩어리부터 맞춰야 바깥 장면이 새 모양을 쓴다 */
  const sync = (scenes: readonly Scene[]) => {
    const rejected = new Map<number, number[]>();
    const changed = new Set<number>();
    const ids = new Set(scenes.map(({ id }) => id));
    for (const id of [...worlds.keys()]) {
      if (ids.has(id)) continue;
      worlds.delete(id);
      assemblies.delete(id);
    }
    for (const scene of innerFirst(scenes)) {
      const isNew = !worlds.has(scene.id);
      const world = worldOf(scene.id);
      const result = syncScene(world, scene.bricks);
      if (result.rejected.length > 0) rejected.set(scene.id, result.rejected);
      if (!result.hasChanged && !isNew) continue;
      changed.add(scene.id);
      if (scene.id !== MAIN_SCENE) assemblies.set(scene.id, makeAssemblyShape(world, isClear));
    }
    return { rejected: rejected as Removal, changed };
  };

  return {
    world: worldOf,
    shapeOf,
    assemblyShape: (id: number) => assemblies.get(id) ?? null,
    sync,
    /**
     * 바꾼 모습을 한 번 맞춰 보고 되돌린다. edited 장면 말고 다른 장면에서
     * 겹치거나 매달릴 데가 없어진 브릭을 알려 준다
     */
    trial(next: readonly Scene[], previous: readonly Scene[], edited: number): Trial {
      const { rejected, changed } = sync(next);
      const overlapping = new Map([...rejected].filter(([id]) => id !== edited));
      const hanging = new Map<number, number[]>();
      for (const id of changed) {
        if (id === edited) continue;
        const loose = worldOf(id).unsupported();
        if (loose.length > 0) hanging.set(id, loose);
      }
      sync(previous);
      return { overlapping, hanging };
    },
    /** 설명서에 쓴다. 끼운 덩어리를 부품으로 펼친 본체의 월드다 */
    flatten(): BuildWorld {
      const flat = createWorld();
      let key = 1;
      for (const { brick, shape } of worldOf(MAIN_SCENE).solids.values()) {
        const pieces = isAssemblyShape(shape) ? expandAssembly(brick, shape) : [brick];
        for (const { part, color, at, turn } of pieces) {
          const partShape = parts.get(part);
          if (partShape) flat.add(solidOf({ key: key++, part, color, at, turn }, partShape, isBaseplate(part)));
        }
      }
      return flat;
    },
  };
}
