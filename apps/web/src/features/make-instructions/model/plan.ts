import {
  assemblyIdOf,
  countParts,
  countScene,
  findGroups,
  findScene,
  groupOfStep,
  indexGroups,
  MAIN_SCENE,
  placeOfStep,
  splitSteps,
  stepCount,
  type Brick,
  type BuildWorld,
  type PartCount,
  type Scene,
  type SceneBrick,
} from '@/entities/brick';

/** 이보다 작은 덩어리는 따로 쪽을 넘기지 않고 쓰는 단계 안의 작은 창에서 만든다 */
const CALLOUT_MOST_BRICKS = 12;
/** 작은 창에 그림이 셋이면 단계 그림의 새 브릭을 가린다 (web.md §작은 창) */
const CALLOUT_MOST_STEPS = 2;

export interface InstructionSource {
  scenes: readonly Scene[];
  /** 장면마다의 월드. 끼운 덩어리는 브릭 하나다 */
  worldOf: (sceneId: number) => BuildWorld;
}

/**
 * 장면 하나를 놓는 순서에서 어디까지인지. 브릭 번호를 단계마다 복사하지 않는다.
 * 8,000개 섹션이 1,000단계면 복사한 번호가 800만 개가 된다
 */
export interface Picture {
  sceneId: number;
  /** order 의 앞에서 몇 개를 놓았는지 */
  count: number;
  /** 이 자리부터 count 까지가 이번에 놓는 것이다 */
  freshFrom: number;
}

export interface Callout {
  sceneId: number;
  name: string;
  count: number;
  steps: Picture[];
}

export interface AssemblyHeader {
  id: number;
  name: string;
  count: number;
}

export interface CoverPage {
  kind: 'cover';
  section: number;
  /** 이번 섹션은 제 색, 앞 섹션은 흐리게 */
  picture: Picture;
}

export interface PartsPage {
  kind: 'parts';
  section: number;
}

export interface StepPage {
  kind: 'step';
  section: number;
  /** 본체는 섹션마다, 덩어리는 덩어리마다 1 부터. 큰 덩어리의 완성된 모습은 0 이다 */
  number: number;
  /** 덩어리를 만드는 단계면 그 덩어리 */
  assembly: AssemblyHeader | null;
  /** 무엇을 만드는지. 이것이 바뀌면 PDF 는 새 쪽을 연다 */
  thing: string;
  picture: Picture;
  callouts: Callout[];
}

export type InstructionPage = CoverPage | PartsPage | StepPage;

export interface SectionSummary {
  name: string;
  brickCount: number;
  parts: PartCount[];
  /** 이 섹션의 첫 장이 pages 의 몇째인지 */
  firstPage: number;
  pageCount: number;
}

export interface InstructionPlan {
  pages: InstructionPage[];
  sections: SectionSummary[];
  /** 장면마다 놓는 순서 */
  orders: ReadonlyMap<number, readonly number[]>;
  brickCount: number;
}

interface SceneSteps {
  order: number[];
  /** 단계마다 order 의 끝 자리 */
  ends: number[];
  things: string[];
}

/** 단계로 나뉜 브릭을 놓는 순서와 끝 자리로 바꾼다 */
function toSceneSteps(steps: readonly { bricks: readonly Brick[]; thing: string }[], order: number[] = []): SceneSteps {
  const ends: number[] = [];
  const things: string[] = [];
  for (const { bricks, thing } of steps) {
    if (bricks.length === 0) continue;
    order.push(...bricks.map(({ key }) => key));
    ends.push(order.length);
    things.push(thing);
  }
  return { order, ends, things };
}

/** 끊은 단계는 그대로, 끊지 않았으면 자동으로 나눈다. 빈 단계는 건너뛴다 */
function cutOrSplit(
  world: BuildWorld,
  bricks: readonly (Brick & { step: number })[],
  settled: ReadonlySet<number>,
  isCut: boolean,
  thingOf: (group: number) => string,
): { bricks: Brick[]; thing: string }[] {
  const placed = bricks.filter(({ key }) => world.solids.has(key));
  const keys = new Set(placed.map(({ key }) => key));
  if (!isCut)
    return splitSteps(world, keys, settled).map(({ bricks: picked, group }) => ({
      bricks: picked,
      thing: thingOf(group),
    }));
  const groupIndex = indexGroups(findGroups(world, keys));
  const byStep = new Map<number, Brick[]>();
  for (const brick of placed) {
    const list = byStep.get(brick.step);
    if (list) list.push(brick);
    else byStep.set(brick.step, [brick]);
  }
  return [...byStep.entries()]
    .sort(([first], [second]) => first - second)
    .map(([, picked]) => ({ bricks: picked, thing: thingOf(groupOfStep(groupIndex, picked)) }));
}

const addCount = (counts: Map<string, number>, key: string, count: number) =>
  counts.set(key, (counts.get(key) ?? 0) + count);

/**
 * 설명서의 장 목록을 만든다. 그림은 그리지 않는다.
 * 섹션마다 표지, 부품표, 단계 순서다. 덩어리는 그 섹션에서 처음 쓰는 단계 앞에 안쪽부터 넣는다.
 * 섹션 하나만 뽑아도 그 섹션에 쓰는 덩어리가 들어 있도록, 덩어리는 쓰는 섹션마다 다시 나온다
 */
export function planInstructions({ scenes, worldOf }: InstructionSource): InstructionPlan {
  const main = findScene(scenes, MAIN_SCENE);
  if (!main) return { pages: [], sections: [], orders: new Map(), brickCount: 0 };
  const sceneOf = (id: number) => findScene(scenes, id);
  const counted = new Map<number, number>();
  const sizeOf = (id: number) => countScene(scenes, id, counted);

  // 덩어리 하나 안에 든 덩어리와 부품을 펼쳐 센 것. 덩어리마다 한 번만 센다
  const usageMemo = new Map<number, Map<number, number>>();
  const partsMemo = new Map<number, Map<string, number>>();
  const usageInside = (id: number): Map<number, number> => {
    const known = usageMemo.get(id);
    if (known) return known;
    const usage = new Map<number, number>();
    usageMemo.set(id, usage);
    for (const { part } of sceneOf(id)?.bricks ?? []) {
      const child = assemblyIdOf(part);
      if (child === null) continue;
      usage.set(child, (usage.get(child) ?? 0) + 1);
      for (const [inner, count] of usageInside(child)) usage.set(inner, (usage.get(inner) ?? 0) + count);
    }
    return usage;
  };
  const partsInside = (id: number): Map<string, number> => {
    const known = partsMemo.get(id);
    if (known) return known;
    const parts = new Map<string, number>();
    partsMemo.set(id, parts);
    for (const { part, color } of sceneOf(id)?.bricks ?? []) {
      const child = assemblyIdOf(part);
      if (child === null) addCount(parts, `${part} ${color}`, 1);
      else for (const [key, count] of partsInside(child)) addCount(parts, key, count);
    }
    return parts;
  };

  const assemblyMemo = new Map<number, SceneSteps>();
  const assemblySteps = (id: number): SceneSteps => {
    const known = assemblyMemo.get(id);
    if (known) return known;
    const scene = sceneOf(id);
    const world = worldOf(id);
    // 덩어리의 섹션은 설명서에서 나누지 않는다. 덩어리 전체가 한 묶음이다
    const steps = scene ? cutOrSplit(world, scene.bricks, new Set(), stepCount(scene) > 1, () => `a${id}`) : [];
    const made = toSceneSteps(steps);
    assemblyMemo.set(id, made);
    return made;
  };
  const hasInnerAssembly = (id: number) => (sceneOf(id)?.bricks ?? []).some(({ part }) => assemblyIdOf(part) !== null);
  const isSmall = (id: number) =>
    sizeOf(id) <= CALLOUT_MOST_BRICKS && assemblySteps(id).ends.length <= CALLOUT_MOST_STEPS && !hasInnerAssembly(id);

  const pages: InstructionPage[] = [];
  const sections: SectionSummary[] = [];
  const mainWorld = worldOf(MAIN_SCENE);
  const mainOrder: number[] = [];
  const settled = new Set<number>();

  const bricksBySection = new Map<number, SceneBrick[]>();
  for (const brick of main.bricks) {
    const own = placeOfStep(main, brick.step).section;
    const list = bricksBySection.get(own);
    if (list) list.push(brick);
    else bricksBySection.set(own, [brick]);
  }

  for (const [ownSection, { name, steps: sectionSteps }] of main.sections.entries()) {
    const sectionBricks = bricksBySection.get(ownSection) ?? [];
    const firstPage = pages.length;
    const usage = new Map<number, number>();
    const partCounts = new Map<string, number>();
    for (const { part, color } of sectionBricks) {
      const child = assemblyIdOf(part);
      if (child === null) {
        addCount(partCounts, `${part} ${color}`, 1);
        continue;
      }
      usage.set(child, (usage.get(child) ?? 0) + 1);
      for (const [inner, count] of usageInside(child)) usage.set(inner, (usage.get(inner) ?? 0) + count);
      for (const [key, count] of partsInside(child)) addCount(partCounts, key, count);
    }
    const parts = [...partCounts]
      .map(([key, count]) => {
        const [part = '', color = ''] = key.split(' ');
        return { part, color, count };
      })
      .sort((a, b) => b.count - a.count);
    const brickCount = parts.reduce((sum, { count }) => sum + count, 0);
    if (brickCount === 0) continue;
    // 빈 섹션은 건너뛰므로 장의 섹션 번호는 sections 의 자리다
    const section = sections.length;

    // 바닥판을 먼저, 나머지는 끊은 대로 또는 한 가지씩
    const isGround = (key: number) => mainWorld.solids.get(key)?.isGround ?? false;
    const ground = sectionBricks.filter(({ key }) => isGround(key));
    const isCut = sectionSteps > 1;
    const rest = isCut ? sectionBricks : sectionBricks.filter(({ key }) => !isGround(key));
    const groundSettled = new Set([...settled, ...ground.map(({ key }) => key)]);
    const mainSteps = [
      ...(isCut ? [] : [{ bricks: ground as Brick[], thing: 'ground' }]),
      ...cutOrSplit(mainWorld, rest, isCut ? settled : groundSettled, isCut, (group) => `g${section}.${group}`),
    ];
    const sectionStart = mainOrder.length;
    const made = toSceneSteps(mainSteps, mainOrder);
    made.order.slice(sectionStart).forEach((key) => settled.add(key));

    pages.push({
      kind: 'cover',
      section,
      picture: { sceneId: MAIN_SCENE, count: mainOrder.length, freshFrom: sectionStart },
    });
    pages.push({ kind: 'parts', section });

    const shown = new Set<number>();
    const pictureOf = (sceneId: number, steps: SceneSteps, index: number): Picture => ({
      sceneId,
      count: steps.ends[index] ?? 0,
      freshFrom: index === 0 ? (sceneId === MAIN_SCENE ? sectionStart : 0) : (steps.ends[index - 1] ?? 0),
    });
    const freshOf = (sceneId: number, picture: Picture) =>
      (sceneId === MAIN_SCENE ? mainOrder : assemblySteps(sceneId).order).slice(picture.freshFrom, picture.count);
    const assembliesIn = (sceneId: number, picture: Picture) =>
      freshOf(sceneId, picture).flatMap((key) => {
        const part = worldOf(sceneId).solids.get(key)?.brick.part ?? '';
        const id = assemblyIdOf(part);
        return id === null ? [] : [id];
      });

    /** 이 그림에서 처음 쓰는 덩어리를 먼저 넣고, 작은 덩어리는 작은 창으로 돌려준다 */
    const prepare = (sceneId: number, picture: Picture): Callout[] => {
      const callouts: Callout[] = [];
      for (const id of assembliesIn(sceneId, picture)) {
        if (shown.has(id)) continue;
        shown.add(id);
        const header = { id, name: sceneOf(id)?.name ?? '', count: usage.get(id) ?? 1 };
        const steps = assemblySteps(id);
        if (isSmall(id)) {
          callouts.push({
            sceneId: id,
            name: header.name,
            count: header.count,
            steps: steps.ends.map((_, index) => pictureOf(id, steps, index)),
          });
          continue;
        }
        const finished: Picture = { sceneId: id, count: steps.order.length, freshFrom: steps.order.length };
        pages.push({
          kind: 'step',
          section,
          number: 0,
          assembly: header,
          thing: `a${id}`,
          picture: finished,
          callouts: [],
        });
        steps.ends.forEach((_, index) => {
          const inner = pictureOf(id, steps, index);
          const innerCallouts = prepare(id, inner);
          pages.push({
            kind: 'step',
            section,
            number: index + 1,
            assembly: header,
            thing: `a${id}`,
            picture: inner,
            callouts: innerCallouts,
          });
        });
      }
      return callouts;
    };

    made.ends.forEach((_, index) => {
      const picture = pictureOf(MAIN_SCENE, made, index);
      const callouts = prepare(MAIN_SCENE, picture);
      pages.push({
        kind: 'step',
        section,
        number: index + 1,
        assembly: null,
        thing: made.things[index] ?? '',
        picture,
        callouts,
      });
    });

    sections.push({ name, brickCount, parts, firstPage, pageCount: pages.length - firstPage });
  }

  const orders = new Map<number, readonly number[]>([[MAIN_SCENE, mainOrder]]);
  for (const [id, steps] of assemblyMemo) orders.set(id, steps.order);
  return { pages, sections, orders, brickCount: sections.reduce((sum, { brickCount }) => sum + brickCount, 0) };
}

/** 한 그림의 새 브릭들. 단계의 부품 줄에 쓴다 */
export function freshBricks(
  plan: InstructionPlan,
  worldOf: (sceneId: number) => BuildWorld,
  picture: Picture,
): Brick[] {
  const order = plan.orders.get(picture.sceneId) ?? [];
  const world = worldOf(picture.sceneId);
  return order.slice(picture.freshFrom, picture.count).flatMap((key) => world.solids.get(key)?.brick ?? []);
}

export const partsOfPicture = (plan: InstructionPlan, worldOf: (sceneId: number) => BuildWorld, picture: Picture) =>
  countParts(freshBricks(plan, worldOf, picture));
