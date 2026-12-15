import {
  boundsOfBoxes,
  expandAssembly,
  FACING_DOWN,
  FACING_VECTORS,
  findClearAngle,
  findColor,
  isAssemblyShape,
  isPartShape,
  turnFacing,
  type Box,
  type BrickDraft,
  type BuildWorld,
  type ConnectorShape,
  type DrawnBrick,
} from '@/entities/brick';
import { arrowOf, type Insert } from '../lib/overlay';
import type { InstructionPlan, Picture } from './plan';

/** 앞 단계의 브릭에 흰색을 이만큼 섞는다 */
const FADE = 0.4;
/** 새 브릭의 윤곽. 종이에 찍히니 다크 모드와 상관없다 */
const NEW_OUTLINE = [0.1, 0.12, 0.16] as const;
const CLEAR_OPACITY = 0.6;
const EMPTY_BOX: Box = { low: [0, 0, 0], high: [0, 0, 0] };
/** 스터드 높이 1.7mm 를 0.1LDU 로 */
const STUD_HEIGHT = 40;
/** 이보다 작은 그림은 3스터드 폭으로 맞춘다. 1×1 브릭 하나가 그림을 가득 채우지 않는다 */
const SMALLEST_PICTURE = 600;

/** 설명서가 장면을 읽는 곳. 쌓는 곳의 월드를 그대로 쓴다 */
export interface InstructionScenes {
  worldOf: (sceneId: number) => BuildWorld;
  shapeOf: (part: string) => ConnectorShape | undefined;
}

/**
 * 그리는 방법. step 은 새 브릭만 제 색에 윤곽, cover 는 이번 섹션을 제 색으로,
 * finished 는 모두 제 색으로 그린다
 */
export type PictureStyle = 'step' | 'cover' | 'finished';

/** 그림에서 잠깐 지울 부품. 깜빡일 때 쓴다 */
export interface Blink {
  part: string;
  color: string;
}

export type Angle = { yaw: number; pitch: number };

const toRgb = (hex: string) =>
  [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as [number, number, number];
const fade = (value: number) => value + (1 - value) * FADE;
const faded = ([red, green, blue]: readonly [number, number, number]): [number, number, number] => [
  fade(red),
  fade(green),
  fade(blue),
];

function solidsIn(plan: InstructionPlan, world: BuildWorld, picture: Picture) {
  const order = plan.orders.get(picture.sceneId) ?? [];
  const pick = (keys: readonly number[]) => keys.flatMap((key) => world.solids.get(key) ?? []);
  return { shown: pick(order.slice(0, picture.count)), fresh: pick(order.slice(picture.freshFrom, picture.count)) };
}

/** 그림을 맞출 범위. 넓은 바닥판에 맞추면 브릭이 작아져서 본체는 바닥판을 뺀다 */
export function sceneBounds(world: BuildWorld): Box {
  const solids = [...world.solids.values()];
  const built = solids.filter(({ isGround }) => !isGround);
  const chosen = built.length > 0 ? built : solids;
  return chosen.length > 0 ? boundsOfBoxes(chosen.map(({ bounds }) => bounds)) : EMPTY_BOX;
}

/** 이번 그림에서 끼우는 덩어리들. 덩어리 장면의 아래쪽이 놓인 방향으로 끼운다 */
export function insertsOf(plan: InstructionPlan, scenes: InstructionScenes, picture: Picture): Insert[] {
  const { fresh } = solidsIn(plan, scenes.worldOf(picture.sceneId), picture);
  return fresh
    .filter(({ shape }) => isAssemblyShape(shape))
    .map(({ body, brick }) => ({ body, toward: FACING_VECTORS[turnFacing(brick.turn, FACING_DOWN)] ?? [0, -1, 0] }));
}

/** 새 브릭들의 몸. 작은 창이 그것을 가리는지 볼 때 쓴다 */
export function freshBodyOf(plan: InstructionPlan, scenes: InstructionScenes, picture: Picture): Box[] {
  return solidsIn(plan, scenes.worldOf(picture.sceneId), picture).fresh.flatMap(({ body }) => body);
}

/** 새 브릭이 앞 단계의 브릭에 모두 가려지지 않는 각도 */
export function angleOf(plan: InstructionPlan, scenes: InstructionScenes, picture: Picture, start: Angle) {
  const world = scenes.worldOf(picture.sceneId);
  const { shown, fresh } = solidsIn(plan, world, picture);
  return findClearAngle(shown, fresh, sceneBounds(world), start);
}

/**
 * 한 그림의 브릭들. 끼운 덩어리는 부품으로 펼친다.
 * 끼우는 덩어리는 브릭마다 윤곽을 그리지 않는다. 그러면 무엇이 한 덩어리인지 알 수 없어서 덩어리 전체의 윤곽을 따로 그린다
 */
export function drawPicture(
  plan: InstructionPlan,
  scenes: InstructionScenes,
  picture: Picture,
  style: PictureStyle,
  blink: Blink | null = null,
): DrawnBrick[] {
  const world = scenes.worldOf(picture.sceneId);
  const { shown, fresh } = solidsIn(plan, world, picture);
  const placed = new Set(shown.map(({ brick }) => brick.key));
  const freshKeys = new Set(fresh.map(({ brick }) => brick.key));
  const isSeeThrough = (other: number) =>
    !placed.has(other) || (findColor(world.solids.get(other)?.brick.color ?? '')?.isClear ?? false);

  const drawOne = (
    piece: BrickDraft,
    covered: ReadonlySet<number>,
    isFresh: boolean,
    hasOutline: boolean,
    isGround: boolean,
  ) => {
    const shape = scenes.shapeOf(piece.part);
    const color = findColor(piece.color);
    if (!shape || !color || !isPartShape(shape)) return [];
    const rgb = toRgb(color.hex);
    const isBright = style === 'finished' || isFresh;
    const drawn: DrawnBrick = {
      shape,
      at: piece.at,
      turn: piece.turn,
      rgb: isBright ? rgb : faded(rgb),
      opacity: color.isClear ? CLEAR_OPACITY : 1,
      coveredStuds: covered,
    };
    // 바닥판은 스터드가 많아 윤곽을 그리면 까맣게 덮인다
    if (style === 'step' && isFresh && hasOutline && !isGround) drawn.outline = NEW_OUTLINE;
    return [drawn];
  };

  return shown.flatMap(({ brick, shape, isGround }) => {
    const isFresh = freshKeys.has(brick.key);
    const isBlinking = isFresh && blink !== null && brick.part === blink.part && brick.color === blink.color;
    if (isBlinking) return [];
    const covered = world.coveredStuds(brick.key, isSeeThrough);
    if (!isAssemblyShape(shape)) return drawOne(brick, covered, isFresh, true, isGround);
    return expandAssembly(brick, shape, covered).flatMap((piece) =>
      drawOne(piece, piece.hiddenStuds, isFresh, false, false),
    );
  });
}

/** 덩어리 하나를 다 만든 모습. 부품 줄의 덩어리 그림에 쓴다 */
export function finishedPicture(plan: InstructionPlan, sceneId: number): Picture {
  const count = plan.orders.get(sceneId)?.length ?? 0;
  return { sceneId, count, freshFrom: count };
}

/** 본체 그림이면 바닥판 위에 놓은 것, 덩어리면 덩어리 전체. 끼우는 화살표가 잘리지 않게 그 끝까지 넣는다 */
export function boundsOfPicture(plan: InstructionPlan, scenes: InstructionScenes, picture: Picture): Box {
  const ends = insertsOf(plan, scenes, picture).flatMap((insert) => {
    const { from } = arrowOf(insert);
    return [{ low: from, high: from }];
  });
  const { low, high } = boundsOfBoxes([sceneBounds(scenes.worldOf(picture.sceneId)), ...ends]);
  // 브릭의 범위에는 맨 위 스터드가 없다. 작은 덩어리는 범위가 작아 스터드가 잘리므로 한 칸 더 넣고 최소 크기를 둔다
  const padded = (axis: 0 | 1 | 2, top: number) => {
    const missing = Math.max(0, SMALLEST_PICTURE - (high[axis] + top - low[axis])) / 2;
    return [low[axis] - missing, high[axis] + top + missing] as const;
  };
  const [x, y, z] = [padded(0, 0), padded(1, STUD_HEIGHT), padded(2, 0)];
  return { low: [x[0], y[0], z[0]], high: [x[1], y[1], z[1]] };
}
