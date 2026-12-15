import {
  boundsOfBoxes,
  countParts,
  findClearAngle,
  findColor,
  isPartShape,
  listSteps,
  type Box,
  type Brick,
  type BuildWorld,
  type DrawnBrick,
  type PartCount,
  type Solid,
} from '@/entities/brick';

/** 앞 단계의 브릭에 흰색을 이만큼 섞는다 */
const FADE = 0.4;
/** 새 브릭의 윤곽. 종이에 찍히니 다크 모드와 상관없다 */
const NEW_OUTLINE = [0.1, 0.12, 0.16] as const;
const CLEAR_OPACITY = 0.6;

export interface InstructionStep {
  bricks: readonly Brick[];
  parts: readonly PartCount[];
  /** 지금까지 놓은 것 */
  shown: readonly Solid<Brick>[];
  angle: { yaw: number; pitch: number };
  /** 새 브릭이 가려져서 돌려 보여 준다 */
  isTurned: boolean;
}

export interface Instructions {
  steps: readonly InstructionStep[];
  parts: readonly PartCount[];
  /** 그림을 맞출 범위. 바닥판은 넣지 않는다 */
  bounds: Box;
  brickCount: number;
}

const toRgb = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as [number, number, number];

export function makeInstructions(world: BuildWorld, angle: { yaw: number; pitch: number }): Instructions {
  const solids = [...world.solids.values()];
  // 넓은 바닥판에 맞추면 브릭이 작아진다. 바닥판 위에 놓은 것에 맞춘다
  const built = solids.filter(({ isGround }) => !isGround);
  const bounds = boundsOfBoxes((built.length > 0 ? built : solids).map(({ bounds: own }) => own));
  const shown: Solid<Brick>[] = [];
  const steps = listSteps(world).map((bricks): InstructionStep => {
    const fresh = bricks.flatMap(({ key }) => world.solids.get(key) ?? []);
    const view = findClearAngle(shown, fresh, bounds, angle);
    shown.push(...fresh);
    return { bricks, parts: countParts(bricks), shown: [...shown], angle: view, isTurned: view.isTurned };
  });
  const bricks = solids.map(({ brick }) => brick);
  return { steps, parts: countParts(bricks), bounds, brickCount: bricks.length };
}

/** 한 단계의 모습. 앞 단계의 브릭은 흐리게, 새 브릭은 제 색에 진한 윤곽으로 그린다 */
export function drawStep(world: BuildWorld, step: InstructionStep): DrawnBrick[] {
  const fresh = new Set(step.bricks.map(({ key }) => key));
  const placed = new Set(step.shown.map(({ brick }) => brick.key));
  const isSeeThrough = (other: number) =>
    !placed.has(other) || (findColor(world.solids.get(other)?.brick.color ?? '')?.isClear ?? false);
  return step.shown.flatMap(({ brick, shape, isGround }) => {
    const color = findColor(brick.color);
    // 설명서의 월드는 덩어리를 부품으로 펼친 것이라 모두 부품이다
    if (!color || !isPartShape(shape)) return [];
    const rgb = toRgb(color.hex);
    const isFresh = fresh.has(brick.key);
    return {
      shape,
      at: brick.at,
      turn: brick.turn,
      rgb: isFresh ? rgb : (rgb.map((value) => value + (1 - value) * FADE) as [number, number, number]),
      opacity: color.isClear ? CLEAR_OPACITY : 1,
      coveredStuds: world.coveredStuds(brick.key, isSeeThrough),
      // 바닥판은 스터드가 많아 윤곽을 그리면 까맣게 덮인다
      ...(isFresh && !isGround ? { outline: NEW_OUTLINE } : {}),
    };
  });
}
