import { describe, expect, it } from 'vitest';
import {
  assemblyPart,
  createSceneWorlds,
  MAIN_SCENE,
  type BrickShape,
  type Scene,
  type SceneBrick,
} from '@/entities/brick';
import { testPartShape as shapeOf } from '@/entities/brick/testing';
import { planInstructions, type InstructionPlan, type StepPage } from './plan';

const FLOOR_TOP = 40;
const BRICK_HEIGHT = 240;
const WINDOW = 1;
const WALL = 2;

let nextKey = 1;
const brick = (part: string, [x, y, z]: [number, number, number], step = 0): SceneBrick => ({
  key: nextKey++,
  part,
  color: '4',
  at: [x, y, z],
  turn: 0,
  step,
});
const baseplate = () => brick('3867', [0, FLOOR_TOP, 0]);
const level = (count: number) => FLOOR_TOP + BRICK_HEIGHT * count;
const CORNERS = [
  [-1500, -1500],
  [1500, -1500],
  [-1500, 1500],
  [1500, 1500],
] as const;

function planOf(scenes: Scene[]): { plan: InstructionPlan; steps: StepPage[] } {
  const parts = new Map<string, BrickShape>(['3867', '3005', '3024'].map((id) => [id, shapeOf(id)]));
  const worlds = createSceneWorlds(parts, () => false);
  const { rejected } = worlds.sync(scenes);
  expect(rejected.size).toBe(0);
  const plan = planInstructions({ scenes, worldOf: worlds.world });
  return { plan, steps: plan.pages.filter((page): page is StepPage => page.kind === 'step') };
}

const mainScene = (bricks: SceneBrick[], sections = [{ name: '1부', steps: 1 }]): Scene => ({
  id: MAIN_SCENE,
  name: '본체',
  bricks,
  sections,
});

/** 창문 하나를 두 번 끼운 벽. 벽을 본체에 두 번 끼우면 창문은 넷이다 */
function assemblies(): Scene[] {
  return [
    { id: WINDOW, name: '창문', bricks: [brick('3005', [0, 0, 0])], sections: [{ name: '1부', steps: 1 }] },
    {
      id: WALL,
      name: '벽',
      bricks: [
        brick('3005', [0, 0, 0]),
        brick(assemblyPart(WINDOW), [0, BRICK_HEIGHT, 0]),
        brick(assemblyPart(WINDOW), [0, BRICK_HEIGHT * 2, 0]),
      ],
      sections: [{ name: '1부', steps: 1 }],
    },
  ];
}

describe('planInstructions', () => {
  it('섹션마다 표지와 부품표가 단계 앞에 온다', () => {
    const { plan } = planOf([mainScene([baseplate(), brick('3005', [100, level(1), 100])])]);

    expect(plan.pages.slice(0, 2).map(({ kind }) => kind)).toEqual(['cover', 'parts']);
  });

  it('끊지 않은 섹션에서 떨어진 기둥 넷은 하나씩 쌓인다', () => {
    const bricks = [baseplate()];
    for (let height = 1; height <= 3; height++) {
      for (const [x, z] of CORNERS) bricks.push(brick('3005', [x, level(height), z]));
    }
    const { steps } = planOf([mainScene(bricks)]);
    const things = steps.map(({ thing }) => thing).filter((thing) => thing !== 'ground');

    expect(new Set(things).size).toBe(4);
    expect(things).toEqual([...things].sort());
  });

  it('끊은 섹션은 끊은 대로 나오고 빈 단계는 건너뛴다', () => {
    const bricks = [baseplate(), brick('3005', [100, level(1), 100], 0), brick('3005', [100, level(2), 100], 2)];
    const { steps } = planOf([mainScene(bricks, [{ name: '1부', steps: 3 }])]);

    expect(steps.map(({ number }) => number)).toEqual([1, 2]);
  });

  it('덩어리의 단계가 쓰는 단계보다 먼저 나오고, 개수를 곱해 센다', () => {
    const main = mainScene([
      baseplate(),
      brick(assemblyPart(WALL), [-1500, level(1), 100]),
      brick(assemblyPart(WALL), [1500, level(1), 100]),
    ]);
    const { steps } = planOf([main, ...assemblies()]);
    const wallSteps = steps.filter(({ assembly }) => assembly?.id === WALL);
    const firstMainUse = steps.findIndex(({ assembly, thing }) => assembly === null && thing !== 'ground');

    expect(wallSteps[0]?.assembly?.count).toBe(2);
    expect(wallSteps.map(({ number }) => number)).toEqual([0, 1, ...wallSteps.slice(2).map((_, index) => index + 2)]);
    expect(steps.indexOf(wallSteps.at(-1) as StepPage)).toBeLessThan(firstMainUse);
    const callout = wallSteps.flatMap(({ callouts }) => callouts)[0];
    expect(callout).toMatchObject({ sceneId: WINDOW, count: 4 });
  });

  it('두 섹션에 쓰는 덩어리는 섹션마다 나오고, 섹션 부품표를 더하면 작품 전체와 같다', () => {
    const main = mainScene(
      [
        baseplate(),
        brick(assemblyPart(WALL), [-1500, level(1), 100], 0),
        brick(assemblyPart(WALL), [1500, level(1), 100], 1),
      ],
      [
        { name: '1부', steps: 1 },
        { name: '2부', steps: 1 },
      ],
    );
    const { plan, steps } = planOf([main, ...assemblies()]);
    const sectionsWithWall = new Set(
      steps.filter(({ assembly }) => assembly?.id === WALL).map(({ section }) => section),
    );

    expect(sectionsWithWall).toEqual(new Set([0, 1]));
    expect(plan.sections.map(({ brickCount }) => brickCount)).toEqual([4, 3]);
    expect(plan.brickCount).toBe(1 + 3 * 2);
  });

  it('브릭이 없는 섹션은 표지도 없이 건너뛴다', () => {
    const main = mainScene(
      [baseplate(), brick('3005', [100, level(1), 100], 1)],
      [
        { name: '1부', steps: 1 },
        { name: '2부', steps: 1 },
        { name: '3부', steps: 1 },
      ],
    );
    const { plan } = planOf([main]);

    expect(plan.sections.map(({ name }) => name)).toEqual(['1부', '2부']);
  });
});
