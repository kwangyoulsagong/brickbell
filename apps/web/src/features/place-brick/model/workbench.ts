import {
  addBrick,
  assemblyIdOf,
  assemblyPart,
  BRICK_LIMIT,
  canPlaceInto,
  changeBrick,
  countBuild,
  createSceneWorlds,
  facesOf,
  findColor,
  findScene,
  findSpot,
  FLOOR_GRID,
  floorGridAt,
  isBaseplate,
  loadBrickShape,
  loadBrickShapes,
  MAIN_SCENE,
  removeBricks,
  solidOf,
  spinAround,
  splitOff,
  spotOnGrid,
  turnFacing,
  type BrickShape,
  type BuildState,
  type BuildStore,
  type ConnectorShape,
  type DrawnBrick,
  type Hand,
  type Ray,
  type Removal,
  type Scene,
  type SceneBrick,
  type Spot,
  type Steps,
} from '@/entities/brick';
import { checkChange } from './checkChange';
import { drawBrick, LATER_OPACITY, toRgb, type DrawStyle } from './drawBricks';
import { createKeyboardCursor } from './keyboardCursor';
import { MESSAGES } from './messages';
import { isSameList, rulesFor, sortBricks, type View } from './sceneLayers';

export interface WorkbenchState {
  /** 저장해 둔 부품을 모두 받았다. 그 전에는 쌓기와 설명서가 쉰다 */
  isReady: boolean;
  /** 손에 든 부품. 덩어리면 `@` 와 번호다. 받는 중이면 picked 만 바뀐다 */
  held: string | null;
  picked: string | null;
  isMoving: boolean;
  canFlip: boolean;
  selected: number | null;
  /** 고른 것이 끼운 덩어리면 그 번호 */
  selectedAssembly: number | null;
  /** 고른 브릭이 든 단계. 장면의 처음부터 센 번호다 */
  selectedStep: number | null;
  /** 지금 장면. 바뀌면 화면이 처음 각도로 물러난다 */
  sceneId: number;
  /** 다른 장면의 브릭이 같이 빠질 때 먼저 묻는 말 */
  question: string | null;
  message: string;
  /** 화면 읽기 프로그램이 읽는다 */
  announcement: string;
}

export interface Paint {
  selected: string;
  error: string;
  /** 덩어리 장면의 바닥 격자 */
  grid: string;
}

interface Painter {
  show: (layer: 'back' | 'still' | 'live', bricks: readonly DrawnBrick[]) => void;
  land: (facing: number, onLanded: () => void) => void;
}

const NOTHING_HELD = { held: null, isMoving: false, canFlip: false } as const;
const NOTHING_SELECTED = { selected: null, selectedAssembly: null, selectedStep: null } as const;
const GHOST_FADE = 0.55;
const NO_STUDS = new Set<number>();

export type Workbench = ReturnType<typeof createWorkbench>;

/**
 * 쌓는 장면의 손. 무엇을 들고 있는지, 어디를 가리키는지, 무엇을 골랐는지 안다.
 * 쌓은 것 자체는 store 가 갖고, 이것은 그 위에서 일한다
 */
export function createWorkbench(store: BuildStore, paint: () => Paint) {
  const parts = new Map<string, BrickShape>();
  const isClearColor = (color: string) => findColor(color)?.isClear ?? false;
  const worlds = createSceneWorlds(parts, isClearColor);
  const sources = { parts, shapeOf: worlds.shapeOf };
  const listeners = new Set<() => void>();
  let state: WorkbenchState = {
    isReady: false,
    ...NOTHING_HELD,
    ...NOTHING_SELECTED,
    picked: null,
    sceneId: MAIN_SCENE,
    question: null,
    message: '',
    announcement: '',
  };
  let world = worlds.world(MAIN_SCENE);
  let view: View | null = null;
  let rules = rulesFor({ scene: { id: MAIN_SCENE, name: '', bricks: [], sections: [] }, step: 0, hidesOthers: false });
  let hand: Hand | null = null;
  let movingKey: number | null = null;
  let spot: Spot | null = null;
  let lastRay: Ray | null = null;
  let landingKey: number | null = null;
  let painter: Painter | null = null;
  let backSources: readonly unknown[] = [];
  /** `덩어리 열기`로 연 덩어리는 끼울 때 연 곳으로 돌아간다 */
  let returnTo = MAIN_SCENE;
  let pending: (() => void) | null = null;
  const cursor = createKeyboardCursor(() => world);

  const set = (changed: Partial<WorkbenchState>) => {
    state = { ...state, ...changed };
    listeners.forEach((listener) => listener());
  };
  const say = (message: string) => set({ message });
  const scenesNow = () => store.getState().scenes;
  const draw = (brick: SceneBrick | (Spot['draft'] & { key?: number }), style?: DrawStyle) =>
    drawBrick(sources, world, brick, style);

  const drawBack = () => {
    if (!view) return;
    const { before, later } = sortBricks(view);
    const anchor = world.hasFloor ? undefined : world.anchor();
    const anchorBounds = anchor === undefined ? null : (world.solids.get(anchor)?.bounds ?? null);
    const next = [view.scene.id, view.step, view.hidesOthers, anchorBounds, ...before, ...later];
    const withShapes = [...next, ...[...before, ...later].map(({ part }) => worlds.shapeOf(part))];
    if (isSameList(withShapes, backSources)) return;
    backSources = withShapes;
    const drawn = [
      ...before.flatMap((brick) => draw(brick, { isPlain: true })),
      ...later.flatMap((brick) => draw(brick, { isPlain: true, fade: LATER_OPACITY })),
    ];
    if (!world.hasFloor) {
      const grid = toRgb(paint().grid);
      drawn.push({
        shape: FLOOR_GRID,
        at: floorGridAt(anchorBounds),
        turn: 0,
        rgb: grid,
        opacity: 1,
        coveredStuds: NO_STUDS,
        isWire: true,
      });
    }
    painter?.show('back', drawn);
  };
  const drawStill = () => {
    if (!view) return;
    const outline = toRgb(paint().selected);
    const { current } = sortBricks(view);
    painter?.show(
      'still',
      current.flatMap((brick) => {
        if (brick.key === movingKey || brick.key === landingKey || !world.solids.has(brick.key)) return [];
        return draw(brick, brick.key === state.selected ? { outline } : {});
      }),
    );
  };
  const drawLive = () => {
    const outline = spot?.fits === false ? toRgb(paint().error) : undefined;
    const ghost = hand && spot ? draw(spot.draft, { fade: GHOST_FADE, ...(outline ? { outline } : {}) }) : [];
    painter?.show('live', ghost);
  };
  const drawAll = () => {
    drawBack();
    drawStill();
    drawLive();
  };

  const aim = (ray: Ray): Spot | null => {
    if (!hand) return null;
    const hit = world.castRay(ray);
    if (hit) return findSpot(world, hand, hit, movingKey ?? undefined);
    const { from, toward } = ray;
    if (toward[1] >= 0) return null;
    // 바닥이나 격자에 닿는 곳
    const distance = -from[1] / toward[1];
    const point: Steps = [from[0] + toward[0] * distance, 0, from[2] + toward[2] * distance];
    if (world.hasFloor) return findSpot(world, hand, { point, facing: 2 }, movingKey ?? undefined);
    const isEmpty = [...world.solids.keys()].every((key) => key === movingKey);
    return isEmpty ? spotOnGrid(hand, point) : null;
  };
  const refreshSpot = () => {
    spot = hand && lastRay && state.isReady ? aim(lastRay) : null;
    drawLive();
  };

  const holdShape = (part: string, shape: ConnectorShape, color = hand?.color ?? store.getState().color) => {
    const faces = facesOf(shape);
    hand = {
      part,
      shape,
      isGround: world.hasFloor && isBaseplate(part),
      color,
      face: faces[0] ?? { facing: 3, by: 'socket' },
      spin: 0,
    };
    set({ held: part, picked: part, canFlip: faces.length > 1, ...NOTHING_SELECTED });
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

  /** 덩어리를 고치면 끼운 곳까지 본다. 다 되면 store 에 남긴다 */
  const commit = (next: readonly Scene[], onDone?: () => void): boolean => {
    const verdict = checkChange(worlds, scenesNow(), next, state.sceneId);
    if (verdict.kind === 'refuse') {
      say(MESSAGES.overlapsWhereAttached);
      return false;
    }
    const run = () => {
      store.commit(verdict.scenes);
      onDone?.();
    };
    if (verdict.kind === 'ask') {
      pending = run;
      set({ question: MESSAGES.alsoFallsWhereAttached(verdict.count), message: '' });
      return false;
    }
    run();
    return true;
  };

  const refusalOf = (draft: Spot['draft']): string => {
    if (!hand) return MESSAGES.doesNotFit;
    const refusal = world.refuse(solidOf(draft, hand.shape, hand.isGround), movingKey ?? undefined);
    if (refusal === 'later') return MESSAGES.laterStep;
    if (refusal === 'hidden') return MESSAGES.hiddenSection;
    return MESSAGES.doesNotFit;
  };

  const placeHere = (): boolean => {
    if (!hand || !spot || !state.isReady || !view) return false;
    if (!spot.fits) {
      say(refusalOf(spot.draft));
      return false;
    }
    const { draft } = spot;
    const scenes = scenesNow();
    if (movingKey !== null) {
      const key = movingKey;
      return commit(changeBrick(scenes, state.sceneId, key, { at: draft.at, turn: draft.turn }), () => {
        releaseHand();
        set({ selected: key, message: '' });
      });
    }
    const brick: SceneBrick = { ...draft, color: hand.color, key: store.newKey(), step: view.step };
    const next = addBrick(scenes, state.sceneId, brick);
    if (countBuild(next) > BRICK_LIMIT) {
      say(MESSAGES.tooMany);
      return false;
    }
    return commit(next, () => {
      landingKey = brick.key;
      painter?.show('live', draw(brick));
      spot = null;
      painter?.land(turnFacing(brick.turn, 2), () => {
        landingKey = null;
        drawStill();
        refreshSpot();
      });
      set({ message: '' });
    });
  };

  /** 놓인 브릭을 같은 자리에서 90도 돌린다. 붙어 있던 것이 떨어지면 돌리지 않는다 */
  const turnSelected = (key: number): boolean => {
    const solid = world.solids.get(key);
    if (!solid) return false;
    const { brick, shape, isGround } = solid;
    const upFacing = turnFacing(brick.turn, 2);
    const turned = spinAround(brick.turn, upFacing);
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
      if (!found?.fits || found.draft.turn !== turned) continue;
      world.remove(key);
      world.add(solidOf({ ...brick, ...found.draft, key }, shape, isGround));
      const isStillHeld = world.unsupported().length === 0;
      world.remove(key);
      world.add(solid);
      if (!isStillHeld) continue;
      commit(changeBrick(scenesNow(), state.sceneId, key, { at: found.draft.at, turn: found.draft.turn }));
      return true;
    }
    return false;
  };

  /** 장면이 바뀌면 손에 든 덩어리를 그 장면에 끼울 수 있는지 다시 본다 */
  const fitHandTo = (scenes: readonly Scene[], sceneId: number) => {
    if (!hand) return;
    const assemblyId = assemblyIdOf(hand.part);
    if (assemblyId === null) {
      hand = { ...hand, isGround: world.hasFloor && isBaseplate(hand.part) };
      return;
    }
    const shape = worlds.assemblyShape(assemblyId);
    if (!shape || !canPlaceInto(scenes, sceneId, assemblyId)) {
      releaseHand();
      say(shape ? MESSAGES.insideItself : MESSAGES.emptyAssembly);
      return;
    }
    if (shape !== hand.shape) hand = { ...hand, shape };
  };

  const select = (key: number | null) => {
    const brick = key === null ? undefined : world.solids.get(key)?.brick;
    if (key === null || !brick) {
      set({ ...NOTHING_SELECTED });
      return;
    }
    set({ selected: key, selectedAssembly: assemblyIdOf(brick.part), selectedStep: rules.stepOf(key) });
  };

  const openFrom = (sceneId: number, from: number) => {
    returnTo = from;
    store.openScene(sceneId);
  };

  /** 쌓은 것이나 보는 곳이 바뀌면 월드와 그림을 맞춘다 */
  const sync = ({ scenes, sceneId, step, hidesOthers }: BuildState) => {
    if (!state.isReady) return;
    worlds.sync(scenes);
    const scene = findScene(scenes, sceneId);
    if (!scene) return;
    const hasMoved = sceneId !== state.sceneId;
    world.setRules(null);
    world = worlds.world(sceneId);
    view = { scene, step, hidesOthers };
    rules = rulesFor(view);
    world.setRules(rules);
    if (hasMoved) {
      if (movingKey !== null) releaseHand();
      backSources = [];
      set({ sceneId, ...NOTHING_SELECTED, question: null });
      pending = null;
      fitHandTo(scenes, sceneId);
    } else {
      fitHandTo(scenes, sceneId);
      if (state.selected !== null && !(world.solids.has(state.selected) && rules.canSelect(state.selected))) {
        select(null);
      } else if (state.selected !== null) {
        select(state.selected);
      }
    }
    drawAll();
    refreshSpot();
  };

  let opening: Promise<void> | null = null;
  const openSaved = async () => {
    const { scenes } = store.getState();
    const ids = scenes.flatMap(({ bricks }) =>
      bricks.flatMap(({ part }) => (assemblyIdOf(part) === null ? [part] : [])),
    );
    const { shapes: loaded, failed } = await loadBrickShapes(ids);
    loaded.forEach((shape, id) => parts.set(id, shape));
    const { rejected } = worlds.sync(scenes);
    const hanging = new Map(scenes.map(({ id }) => [id, worlds.world(id).unsupported()]));
    const removal: Removal = new Map(
      scenes.map(({ id }) => [id, [...(rejected.get(id) ?? []), ...(hanging.get(id) ?? [])]]),
    );
    if (failed.length > 0) {
      say(MESSAGES.savedPartsFailed);
      return;
    }
    store.discard(removal);
    set({ isReady: true });
    sync(store.getState());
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
      backSources = [];
      drawAll();
    },
    /** 지금 장면의 월드. 처음 각도로 물러날 때 쓴다 */
    currentWorld: () => world,
    /** 설명서에 쓴다. 장면마다의 월드와 부품 모양을 그대로 빌려준다 */
    instructionScenes: () => ({ worldOf: worlds.world, shapeOf: worlds.shapeOf }),
    /** 처음 열 때. 저장해 둔 부품을 받고, 이제 놓을 수 없는 것은 뺀다 */
    open() {
      // 개발 모드는 effect 를 두 번 부른다. 한 번만 연다
      opening ??= openSaved();
      return opening;
    },
    sync,
    async pick(part: string) {
      if (part === state.held && movingKey === null) return;
      set({ picked: part, message: '' });
      try {
        const shape = await loadBrickShape(part);
        if (state.picked !== part) return;
        parts.set(part, shape);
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
      if (hand && movingKey === null && assemblyIdOf(hand.part) === null) {
        hand = { ...hand, color };
        refreshSpot();
      }
      if (state.selected !== null && state.selectedAssembly === null) {
        store.commit(changeBrick(scenesNow(), state.sceneId, state.selected, { color }));
      }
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
      select(hit && rules.canSelect(hit.key) ? hit.key : null);
      set({ message: '' });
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
      select(null);
      drawStill();
    },
    moveSelected() {
      const key = state.selected;
      const brick = key === null ? undefined : world.solids.get(key)?.brick;
      const shape = brick && worlds.shapeOf(brick.part);
      if (key === null || !brick || !shape) return;
      if (world.hangingOn(key).length > 0) {
        say(MESSAGES.removeTopFirst);
        return;
      }
      movingKey = key;
      holdShape(brick.part, shape, brick.color);
      set({ isMoving: true });
      drawStill();
    },
    turnSelected() {
      if (state.selected !== null && !turnSelected(state.selected)) say(MESSAGES.doesNotFit);
    },
    paintSelected() {
      const key = state.selected;
      const { color } = store.getState();
      if (key === null || state.selectedAssembly !== null) return;
      if (world.solids.get(key)?.brick.color === color) say(MESSAGES.pickColorFirst);
      else store.commit(changeBrick(scenesNow(), state.sceneId, key, { color }));
    },
    removeSelected() {
      const key = state.selected;
      if (key === null) return;
      const hanging = world.hangingOn(key);
      const next = removeBricks(scenesNow(), new Map([[state.sceneId, [key, ...hanging]]]));
      commit(next, () => {
        select(null);
        set({ message: hanging.length > 0 ? MESSAGES.removedWith(hanging.length) : '' });
      });
    },
    /** 같이 빠지는 브릭이 있다고 물은 것에 답한다 */
    answer(isYes: boolean) {
      const run = pending;
      pending = null;
      set({ question: null });
      if (isYes) run?.();
    },
    /** 이 장면으로 간다. 장면 줄에서 고른 덩어리는 끼우면 본체로 돌아간다 */
    openScene: (sceneId: number) => openFrom(sceneId, MAIN_SCENE),
    /** 고른 덩어리 안으로 들어간다. 끼우면 지금 장면으로 돌아온다 */
    openSelected() {
      if (state.selectedAssembly !== null) openFrom(state.selectedAssembly, state.sceneId);
    },
    /** 덩어리를 손에 들고 끼울 곳으로 돌아간다 */
    holdAssembly(assemblyId: number) {
      const shape = worlds.assemblyShape(assemblyId);
      if (!shape) {
        say(MESSAGES.emptyAssembly);
        return;
      }
      const scenes = scenesNow();
      const host = findScene(scenes, returnTo) && returnTo !== assemblyId ? returnTo : MAIN_SCENE;
      if (!canPlaceInto(scenes, host, assemblyId)) {
        say(MESSAGES.insideItself);
        return;
      }
      returnTo = MAIN_SCENE;
      movingKey = null;
      store.openScene(host);
      set({ message: '' });
      holdShape(assemblyPart(assemblyId), shape);
    },
    /** 끼운 곳 하나만 새 덩어리로 바꾼다 */
    splitSelected() {
      const key = state.selected;
      if (key === null) return;
      const split = splitOff(scenesNow(), state.sceneId, key, store.newKey);
      if (split) store.commit(split.scenes);
    },
    /** 키보드로 놓을 자리를 옮긴다 */
    moveCursor(step: Parameters<typeof cursor.move>[0], yaw: number) {
      const target = cursor.move(step, yaw);
      const isEmpty = !world.hasFloor && world.solids.size === 0;
      if (!hand || !state.isReady) spot = null;
      else spot = isEmpty ? spotOnGrid(hand, target.point) : findSpot(world, hand, target, movingKey ?? undefined);
      lastRay = null;
      drawLive();
      set({ announcement: cursor.describe(target.point, spot?.fits ?? false) });
    },
  };
}
