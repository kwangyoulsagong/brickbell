import {
  BRICK_LIMIT,
  createWorld,
  facesOf,
  findColor,
  findSpot,
  isBaseplate,
  loadBrickShape,
  loadBrickShapes,
  solidOf,
  spinAround,
  turnFacing,
  type Brick,
  type BrickShape,
  type BuildStore,
  type DrawnBrick,
  type Hand,
  type Ray,
  type Spot,
  type Steps,
} from '@/entities/brick';
import { MESSAGES } from './messages';
import { createKeyboardCursor } from './keyboardCursor';

export interface WorkbenchState {
  /** 저장해 둔 부품을 모두 받았다. 그 전에는 쌓기와 설명서가 쉰다 */
  isReady: boolean;
  /** 손에 든 부품. 받는 중이면 picked 만 바뀐다 */
  held: string | null;
  picked: string | null;
  isMoving: boolean;
  canFlip: boolean;
  selected: number | null;
  message: string;
  /** 화면 읽기 프로그램이 읽는다 */
  announcement: string;
}

export interface Paint {
  selected: string;
  error: string;
}

interface Painter {
  show: (layer: 'still' | 'live', bricks: readonly DrawnBrick[]) => void;
  land: (facing: number, onLanded: () => void) => void;
}

const NOTHING_HELD = { held: null, isMoving: false, canFlip: false } as const;
const GHOST_OPACITY = 0.55;
const CLEAR_OPACITY = 0.6;

export type Workbench = ReturnType<typeof createWorkbench>;

const toRgb = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16) / 255,
  parseInt(hex.slice(3, 5), 16) / 255,
  parseInt(hex.slice(5, 7), 16) / 255,
];

/**
 * 쌓는 장면의 손. 무엇을 들고 있는지, 어디를 가리키는지, 무엇을 골랐는지 안다.
 * 쌓은 것 자체는 store 가 갖고, 이것은 그 위에서 일한다.
 */
export function createWorkbench(store: BuildStore, paint: () => Paint) {
  const world = createWorld();
  const shapes = new Map<string, BrickShape>();
  const listeners = new Set<() => void>();
  let state: WorkbenchState = {
    isReady: false,
    ...NOTHING_HELD,
    picked: null,
    selected: null,
    message: '',
    announcement: '',
  };
  let hand: Hand | null = null;
  let movingKey: number | null = null;
  let spot: Spot | null = null;
  let lastRay: Ray | null = null;
  let landingKey: number | null = null;
  let painter: Painter | null = null;
  let shown: readonly Brick[] = [];
  const cursor = createKeyboardCursor(world);

  const set = (changed: Partial<WorkbenchState>) => {
    state = { ...state, ...changed };
    listeners.forEach((listener) => listener());
  };
  const say = (message: string) => set({ message });

  const isClear = (key: number) => findColor(world.solids.get(key)?.brick.color ?? '')?.isClear ?? false;
  const toDrawn = (
    brick: Omit<Brick, 'key'> & { key?: number },
    extra: Partial<DrawnBrick> = {},
  ): DrawnBrick | null => {
    const shape = shapes.get(brick.part);
    const color = findColor(brick.color);
    if (!shape || !color) return null;
    return {
      shape,
      at: brick.at,
      turn: brick.turn,
      rgb: toRgb(color.hex),
      opacity: color.isClear ? CLEAR_OPACITY : 1,
      coveredStuds: brick.key === undefined ? new Set() : world.coveredStuds(brick.key, isClear),
      ...extra,
    };
  };

  const drawStill = () => {
    const { selected } = paint();
    painter?.show(
      'still',
      shown.flatMap((brick) => {
        if (brick.key === movingKey || brick.key === landingKey) return [];
        const outline = brick.key === state.selected ? toRgb(selected) : undefined;
        return toDrawn(brick, outline ? { outline } : {}) ?? [];
      }),
    );
  };
  const drawLive = () => {
    const ghost = hand && spot ? toDrawn({ ...spot.draft }, { opacity: GHOST_OPACITY }) : null;
    const outline = spot?.fits === false ? toRgb(paint().error) : undefined;
    painter?.show('live', ghost ? [{ ...ghost, ...(outline ? { outline } : {}) }] : []);
  };

  /** 놓인 것이 바뀌면 세상을 맞춘다. 저장해 둔 부품을 다 받은 다음에만 부른다 */
  const syncWorld = (bricks: readonly Brick[]) => {
    const keys = new Set(bricks.map(({ key }) => key));
    for (const key of world.solids.keys()) if (!keys.has(key)) world.remove(key);
    const rejected: number[] = [];
    for (const brick of bricks) {
      const known = world.solids.get(brick.key)?.brick;
      if (known === brick) continue;
      if (known) world.remove(brick.key);
      const shape = shapes.get(brick.part);
      if (!shape || !world.add(solidOf(brick, shape, isBaseplate(brick.part)))) rejected.push(brick.key);
    }
    shown = bricks.filter(({ key }) => world.solids.has(key));
    return rejected;
  };

  const refreshSpot = () => {
    spot = hand && lastRay && state.isReady ? aim(lastRay) : null;
    drawLive();
  };
  const aim = (ray: Ray): Spot | null => {
    if (!hand) return null;
    const hit = world.castRay(ray);
    if (hit) return findSpot(world, hand, hit, movingKey ?? undefined);
    const { from, toward } = ray;
    if (toward[1] >= 0) return null;
    // 바닥에 닿는 곳. 바닥판만 놓을 수 있고, 다른 것은 들어가지 않는다고 보여 준다
    const distance = -from[1] / toward[1];
    const point: Steps = [from[0] + toward[0] * distance, 0, from[2] + toward[2] * distance];
    return findSpot(world, hand, { point, facing: 2 }, movingKey ?? undefined);
  };

  const holdShape = (part: string, shape: BrickShape, face = 0, spin = 0) => {
    const faces = facesOf(shape);
    hand = {
      part,
      shape,
      isGround: isBaseplate(part),
      color: hand?.color ?? store.getState().color,
      face: faces[face % Math.max(1, faces.length)] ?? { facing: 3, by: 'socket' },
      spin,
    };
    set({ held: part, picked: part, canFlip: faces.length > 1, selected: null });
    refreshSpot();
  };

  const releaseHand = () => {
    hand = null;
    movingKey = null;
    spot = null;
    set({ ...NOTHING_HELD, picked: null });
    drawStill();
    drawLive();
  };

  const placeHere = (): boolean => {
    if (!hand || !spot || !state.isReady) return false;
    if (!spot.fits) {
      say(MESSAGES.doesNotFit);
      return false;
    }
    const { draft } = spot;
    if (movingKey !== null) {
      store.move(movingKey, draft);
      const key = movingKey;
      releaseHand();
      set({ selected: key, message: '' });
      return true;
    }
    if (store.getState().bricks.length >= BRICK_LIMIT) {
      say(MESSAGES.tooMany);
      return false;
    }
    const placed = store.place({ ...draft, color: hand.color });
    if (!placed) return false;
    landingKey = placed.key;
    const live = toDrawn(placed);
    painter?.show('live', live ? [live] : []);
    spot = null;
    painter?.land(turnFacing(placed.turn, 2), () => {
      landingKey = null;
      drawStill();
      refreshSpot();
    });
    set({ message: '' });
    return true;
  };

  /** 놓인 브릭을 같은 자리에서 90도 돌린다. 붙어 있던 것이 떨어지면 돌리지 않는다 */
  const turnSelected = (key: number): boolean => {
    const solid = world.solids.get(key);
    if (!solid) return false;
    const { brick, shape, isGround } = solid;
    const upFacing = turnFacing(brick.turn, 2);
    const turned = { ...brick, turn: spinAround(brick.turn, upFacing) };
    const middle = (axis: 0 | 1 | 2) => (solid.bounds.low[axis] + solid.bounds.high[axis]) / 2;
    const faces = facesOf(shape);
    const trial: Hand = {
      part: brick.part,
      shape,
      isGround,
      color: brick.color,
      face: faces[0] ?? { facing: 3, by: 'socket' },
      spin: 0,
    };
    const target = { point: [middle(0), solid.bounds.low[1], middle(2)] as Steps, facing: 2 };
    for (let spin = 0; spin < 4; spin++) {
      const found = findSpot(world, { ...trial, spin }, target, key);
      if (!found?.fits || found.draft.turn !== turned.turn) continue;
      world.remove(key);
      world.add(solidOf({ ...brick, ...found.draft, key }, shape, isGround));
      const isStillHeld = world.unsupported().length === 0;
      world.remove(key);
      world.add(solid);
      if (!isStillHeld) continue;
      store.move(key, found.draft);
      return true;
    }
    return false;
  };

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    connect(next: Painter | null) {
      painter = next;
      drawStill();
      drawLive();
    },
    world,
    shapes: shapes as ReadonlyMap<string, BrickShape>,
    /** 처음 열 때. 저장해 둔 부품을 받고, 이제 놓을 수 없는 것은 뺀다 */
    async open(bricks: readonly Brick[]) {
      const { shapes: loaded, failed } = await loadBrickShapes(bricks.map(({ part }) => part));
      loaded.forEach((shape, id) => shapes.set(id, shape));
      if (failed.length > 0) {
        shown = bricks.filter(({ part }) => shapes.has(part));
        drawStill();
        say(MESSAGES.savedPartsFailed);
        return;
      }
      const rejected = syncWorld(bricks);
      const hanging = world.unsupported();
      store.discard([...rejected, ...hanging]);
      hanging.forEach((key) => world.remove(key));
      shown = shown.filter(({ key }) => world.solids.has(key));
      set({ isReady: true });
      drawStill();
      refreshSpot();
    },
    sync(bricks: readonly Brick[]) {
      if (!state.isReady) return;
      syncWorld(bricks);
      if (state.selected !== null && !world.solids.has(state.selected)) set({ selected: null });
      drawStill();
      refreshSpot();
    },
    async pick(part: string) {
      if (part === state.held && movingKey === null) return;
      set({ picked: part, message: '' });
      try {
        const shape = await loadBrickShape(part);
        if (state.picked !== part) return;
        shapes.set(part, shape);
        movingKey = null;
        holdShape(part, shape);
        drawStill();
      } catch {
        if (state.picked !== part) return;
        set({ picked: state.held, message: MESSAGES.partFailed });
      }
    },
    setColor(color: string) {
      store.pickColor(color);
      if (hand && movingKey === null) {
        hand = { ...hand, color };
        refreshSpot();
      }
      if (state.selected !== null) store.paint(state.selected, color);
    },
    point(ray: Ray | null) {
      lastRay = ray;
      refreshSpot();
    },
    /** 누른 곳에 놓거나, 손이 비었으면 그 브릭을 고른다 */
    tap(ray: Ray) {
      lastRay = ray;
      if (hand) {
        refreshSpot();
        placeHere();
        return;
      }
      const hit = world.castRay(ray);
      set({ selected: hit?.key ?? null, message: '' });
      drawStill();
    },
    place: placeHere,
    spinHand() {
      if (!hand) return;
      hand = { ...hand, spin: (hand.spin + 1) % 4 };
      refreshSpot();
    },
    flipHand() {
      if (!hand) return;
      const faces = facesOf(hand.shape);
      const index = faces.findIndex(({ facing, by }) => facing === hand?.face.facing && by === hand.face.by);
      hand = { ...hand, face: faces[(index + 1) % faces.length] ?? hand.face, spin: 0 };
      refreshSpot();
    },
    dropHand: releaseHand,
    deselect() {
      set({ selected: null });
      drawStill();
    },
    moveSelected() {
      const key = state.selected;
      const brick = key === null ? undefined : world.solids.get(key)?.brick;
      const shape = brick && shapes.get(brick.part);
      if (key === null || !brick || !shape) return;
      if (world.hangingOn(key).length > 0) {
        say(MESSAGES.removeTopFirst);
        return;
      }
      movingKey = key;
      holdShape(brick.part, shape);
      if (hand) hand = { ...hand, color: brick.color };
      set({ isMoving: true });
      drawStill();
    },
    turnSelected() {
      if (state.selected !== null && !turnSelected(state.selected)) say(MESSAGES.doesNotFit);
    },
    paintSelected() {
      const key = state.selected;
      const { color } = store.getState();
      if (key === null) return;
      if (world.solids.get(key)?.brick.color === color) say(MESSAGES.pickColorFirst);
      else store.paint(key, color);
    },
    removeSelected() {
      const key = state.selected;
      if (key === null) return;
      const hanging = world.hangingOn(key);
      store.remove([key, ...hanging]);
      set({ selected: null, message: hanging.length > 0 ? MESSAGES.removedWith(hanging.length) : '' });
    },
    /** 키보드로 놓을 자리를 옮긴다 */
    moveCursor(step: Parameters<typeof cursor.move>[0], yaw: number) {
      const target = cursor.move(step, yaw);
      spot = hand && state.isReady ? findSpot(world, hand, target, movingKey ?? undefined) : null;
      lastRay = null;
      drawLive();
      set({ announcement: cursor.describe(target.point, spot?.fits ?? false) });
    },
  };
}
