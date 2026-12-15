import type { Scene, SceneBrick, Section } from './types';

/** 본체의 장면 번호 */
export const MAIN_SCENE = 0;
const ASSEMBLY_MARK = '@';
const FIRST_SECTION_NAME = '1부';
const ASSEMBLY_NAME = '덩어리';
const COPY_SUFFIX = ' 복사';
export const NAME_LIMIT = 20;

export const assemblyPart = (sceneId: number) => `${ASSEMBLY_MARK}${sceneId}`;
/** 끼운 덩어리가 아니면 null */
export function assemblyIdOf(part: string): number | null {
  if (!part.startsWith(ASSEMBLY_MARK)) return null;
  const id = Number(part.slice(ASSEMBLY_MARK.length));
  return Number.isInteger(id) ? id : null;
}

export const firstSections = (): Section[] => [{ name: FIRST_SECTION_NAME, steps: 1 }];

/** 덩어리의 관계만 볼 때 쓰는 모양. 저장된 줄에도 쓴다 */
interface Linked {
  id: number;
  bricks: readonly { part: string }[];
}

export const findScene = <Known extends Linked>(scenes: readonly Known[], id: number) =>
  scenes.find((scene) => scene.id === id);

const replaceScene = (scenes: readonly Scene[], id: number, change: (scene: Scene) => Scene): Scene[] =>
  scenes.map((scene) => (scene.id === id ? change(scene) : scene));

/** 장면에 바로 끼운 덩어리 번호들 */
function childrenOf(scene: Linked): number[] {
  return scene.bricks.flatMap(({ part }) => assemblyIdOf(part) ?? []);
}

/** 이 덩어리를 바로 끼운 장면들 */
export function hostsOf(scenes: readonly Scene[], assemblyId: number): Scene[] {
  return scenes.filter((scene) => childrenOf(scene).includes(assemblyId));
}

export const isPlaced = (scenes: readonly Scene[], assemblyId: number) => hostsOf(scenes, assemblyId).length > 0;

/** 그 장면 안에 끼운 덩어리를 펼쳐 센 브릭 수 */
export function countScene(scenes: readonly Scene[], id: number, counted = new Map<number, number>()): number {
  const known = counted.get(id);
  if (known !== undefined) return known;
  // 고리가 생긴 저장은 읽을 때 걸러진다. 그래도 끝없이 돌지 않게 먼저 0 을 적는다
  counted.set(id, 0);
  const total = (findScene(scenes, id)?.bricks ?? []).reduce((sum, { part }) => {
    const child = assemblyIdOf(part);
    return sum + (child === null ? 1 : countScene(scenes, child, counted));
  }, 0);
  counted.set(id, total);
  return total;
}

/** 작품의 브릭 수. 아무 데도 끼우지 않은 덩어리는 한 벌로 센다 */
export function countBuild(scenes: readonly Scene[]): number {
  const counted = new Map<number, number>();
  const placed = new Set(scenes.flatMap(childrenOf));
  return scenes.reduce((sum, { id }) => (placed.has(id) ? sum : sum + countScene(scenes, id, counted)), 0);
}

/** 그 장면 안에 이 덩어리가 들어 있는지. 끼운 덩어리 안까지 본다 */
export function contains(scenes: readonly Linked[], hostId: number, assemblyId: number): boolean {
  const seen = new Set<number>();
  const visit = (id: number): boolean => {
    if (id === assemblyId) return true;
    if (seen.has(id)) return false;
    seen.add(id);
    const scene = findScene(scenes, id);
    return scene ? childrenOf(scene).some(visit) : false;
  };
  return visit(hostId);
}

/** 덩어리를 그 장면에 끼울 수 있는지. 자기 자신이나 자기를 넣은 덩어리에는 끼울 수 없다 */
export const canPlaceInto = (scenes: readonly Scene[], hostId: number, assemblyId: number) =>
  hostId !== assemblyId && !contains(scenes, assemblyId, hostId);

/** 안쪽 덩어리부터. 바깥 덩어리의 모양은 안쪽 모양으로 만든다 */
export function innerFirst(scenes: readonly Scene[]): Scene[] {
  const ordered: Scene[] = [];
  const done = new Set<number>();
  const visit = (scene: Scene) => {
    if (done.has(scene.id)) return;
    done.add(scene.id);
    for (const child of childrenOf(scene)) {
      const inner = findScene(scenes, child);
      if (inner) visit(inner);
    }
    ordered.push(scene);
  };
  scenes.forEach(visit);
  return ordered;
}

// 단계와 섹션

export const stepCount = (scene: Scene) => scene.sections.reduce((sum, { steps }) => sum + steps, 0);
export const lastStep = (scene: Scene) => stepCount(scene) - 1;

export interface StepPlace {
  section: number;
  /** 섹션 안에서 0 부터 */
  step: number;
  /** 섹션 안의 단계 수 */
  steps: number;
  /** 섹션의 첫 단계가 장면에서 몇 번째인지 */
  first: number;
}

/** 장면의 단계 번호가 몇째 섹션의 몇째 단계인지 */
export function placeOfStep(scene: Scene, step: number): StepPlace {
  let first = 0;
  for (const [section, { steps }] of scene.sections.entries()) {
    if (step < first + steps) return { section, step: step - first, steps, first };
    first += steps;
  }
  const lastIndex = scene.sections.length - 1;
  const steps = scene.sections[lastIndex]?.steps ?? 1;
  return { section: lastIndex, step: steps - 1, steps, first: first - steps };
}

export const sectionOf = (scene: Scene, step: number) => placeOfStep(scene, step).section;

const isStepEmpty = (scene: Scene, step: number) => !scene.bricks.some((brick) => brick.step === step);

/** 마지막 단계에 브릭이 있을 때만 끊을 수 있다 */
export const canCutStep = (scene: Scene, step: number) => step === lastStep(scene) && !isStepEmpty(scene, step);

export function cutStep(scenes: readonly Scene[], sceneId: number): Scene[] {
  return replaceScene(scenes, sceneId, (scene) => ({
    ...scene,
    sections: scene.sections.map((section, index) =>
      index === scene.sections.length - 1 ? { ...section, steps: section.steps + 1 } : section,
    ),
  }));
}

/** 마지막 섹션에 브릭이 있을 때만 나눈다 */
export function canSplitSection(scene: Scene, step: number): boolean {
  const { section, first, steps } = placeOfStep(scene, step);
  if (section !== scene.sections.length - 1) return false;
  return scene.bricks.some((brick) => brick.step >= first && brick.step < first + steps);
}

/** 지금 단계 뒤에서 나눈다. 마지막 단계에서 나누면 새 섹션에 빈 단계 하나가 생긴다. 새 섹션의 첫 단계를 준다 */
export function splitSection(scenes: readonly Scene[], sceneId: number, step: number): Scene[] {
  return replaceScene(scenes, sceneId, (scene) => {
    const { section, step: inside, steps } = placeOfStep(scene, step);
    const kept = inside + 1;
    const moved = Math.max(1, steps - kept);
    const name = `${scene.sections.length + 1}부`;
    const sections = scene.sections.flatMap((known, index) =>
      index === section
        ? [
            { ...known, steps: kept },
            { name, steps: moved },
          ]
        : [known],
    );
    return { ...scene, sections };
  });
}

export function renameSection(scenes: readonly Scene[], sceneId: number, section: number, name: string): Scene[] {
  return replaceScene(scenes, sceneId, (scene) => ({
    ...scene,
    sections: scene.sections.map((known, index) => (index === section ? { ...known, name } : known)),
  }));
}

// 브릭

export function addBrick(scenes: readonly Scene[], sceneId: number, brick: SceneBrick): Scene[] {
  return replaceScene(scenes, sceneId, (scene) => ({ ...scene, bricks: [...scene.bricks, brick] }));
}

export function changeBrick(
  scenes: readonly Scene[],
  sceneId: number,
  key: number,
  changed: Partial<Omit<SceneBrick, 'key'>>,
): Scene[] {
  return replaceScene(scenes, sceneId, (scene) => ({
    ...scene,
    bricks: scene.bricks.map((brick) => (brick.key === key ? { ...brick, ...changed } : brick)),
  }));
}

/** 장면 번호마다 뺄 브릭 번호 */
export type Removal = ReadonlyMap<number, readonly number[]>;

export function removeBricks(scenes: readonly Scene[], removal: Removal): Scene[] {
  return scenes.map((scene) => {
    const keys = new Set(removal.get(scene.id) ?? []);
    return keys.size === 0 ? scene : { ...scene, bricks: scene.bricks.filter(({ key }) => !keys.has(key)) };
  });
}

// 덩어리

const nextSceneId = (scenes: readonly Scene[]) => Math.max(MAIN_SCENE, ...scenes.map(({ id }) => id)) + 1;

/** "덩어리 3" 처럼 지금 있는 것보다 하나 큰 번호 */
function nextAssemblyName(scenes: readonly Scene[]): string {
  const numbers = scenes.flatMap(({ name }) => {
    const match = new RegExp(`^${ASSEMBLY_NAME} (\\d+)$`).exec(name);
    return match ? [Number(match[1])] : [];
  });
  return `${ASSEMBLY_NAME} ${Math.max(0, ...numbers) + 1}`;
}

export function addAssembly(scenes: readonly Scene[]): { scenes: Scene[]; id: number } {
  const id = nextSceneId(scenes);
  const scene: Scene = { id, name: nextAssemblyName(scenes), bricks: [], sections: firstSections() };
  return { scenes: [...scenes, scene], id };
}

export function renameScene(scenes: readonly Scene[], id: number, name: string): Scene[] {
  return replaceScene(scenes, id, (scene) => ({ ...scene, name }));
}

/** 끼운 곳이 있는 덩어리는 지울 수 없다. 그때는 그대로 준다 */
export function deleteAssembly(scenes: readonly Scene[], id: number): Scene[] {
  if (id === MAIN_SCENE || isPlaced(scenes, id)) return [...scenes];
  return scenes.filter((scene) => scene.id !== id);
}

/**
 * 끼운 곳 하나만 새 덩어리로 바꾼다. 새 덩어리는 원래 덩어리를 그대로 복사한 것이다.
 * 안에 든 덩어리는 복사하지 않고 같은 것을 가리킨다
 */
export function splitOff(
  scenes: readonly Scene[],
  hostId: number,
  key: number,
  makeKey: () => number,
): { scenes: Scene[]; id: number } | null {
  const placed = findScene(scenes, hostId)?.bricks.find((brick) => brick.key === key);
  const sourceId = placed ? assemblyIdOf(placed.part) : null;
  const source = sourceId === null ? undefined : findScene(scenes, sourceId);
  if (!source) return null;
  const id = nextSceneId(scenes);
  const name = `${source.name}${COPY_SUFFIX}`.slice(0, NAME_LIMIT);
  const copy: Scene = { ...source, id, name, bricks: source.bricks.map((brick) => ({ ...brick, key: makeKey() })) };
  return { scenes: changeBrick([...scenes, copy], hostId, key, { part: assemblyPart(id) }), id };
}
