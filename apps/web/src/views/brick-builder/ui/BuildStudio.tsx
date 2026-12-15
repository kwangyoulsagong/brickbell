'use client';

import { Button } from 'design-system';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  assemblyIdOf,
  boundsOfBoxes,
  createBuildStore,
  findBrickPart,
  findScene,
  isPlaced,
  MAIN_SCENE,
  placeOfStep,
  type Box,
  type BuildStage,
} from '@/entities/brick';
import { listSections, SECTION_TIP, SECTION_TIP_COUNT, StepBar } from '@/features/cut-steps';
import { InstructionDialog, type InstructionSource } from '@/features/make-instructions';
import { BrickPicker, readFilter, writeFilter, type BrickFilter } from '@/features/pick-bricks';
import { BuildScene, HandButtons, MESSAGES } from '@/features/place-brick';
import { addAssemblyScene, AssemblyActions, listSceneChips, SceneBar } from '@/features/switch-scene';
import { useUndoKeys } from '@/shared/lib';
import { IconButton, PageTitle } from '@/shared/ui';
import { useWorkbench } from '../lib/useWorkbench';

const UNSAVED_MESSAGE = '이 기기에 저장할 수 없어요. 나가기 전에 설명서로 저장해 주세요';
const NO_3D_MESSAGE = '이 기기에서는 3D 를 볼 수 없어요. 다른 브라우저로 열어 주세요';
const EMPTY_MESSAGE = '브릭을 하나 이상 놓아 주세요';
/** 빈 덩어리 장면은 바닥 격자(16×16 칸)가 다 보이게 물러난다 */
const GRID_BOUNDS: Box = { low: [-1600, 0, -1600], high: [1600, 240, 1600] };

/** 주소는 이 화면이 replaceState 로만 바꾼다. 따로 알릴 일이 없다 */
const keepStill = () => () => {};

interface Opened {
  source: InstructionSource;
  angle: { yaw: number; pitch: number };
}

export function BuildStudio() {
  const [store] = useState(() => createBuildStore());
  const { workbench, state, build } = useWorkbench(store);
  const { scenes, sceneId, step, hidesOthers, total, color, isSaved, canUndo, canRedo } = build;
  // 서버가 그린 첫 화면과 같아야 해서 주소는 연 다음에 읽는다
  const search = useSyncExternalStore(
    keepStill,
    () => window.location.search,
    () => '',
  );
  const [chosenFilter, setFilter] = useState<BrickFilter | null>(null);
  const filter = chosenFilter ?? readFilter(new URLSearchParams(search));
  const [stage, setStage] = useState<BuildStage | null>(null);
  const [hasStage, setHasStage] = useState(true);
  const [notice, setNotice] = useState('');
  const [sectionTip, setSectionTip] = useState('');
  const [opened, setOpened] = useState<Opened | null>(null);
  const stageRef = useRef<BuildStage | null>(null);
  const hasTippedRef = useRef(false);

  useUndoKeys(store);

  useEffect(() => {
    window.addEventListener('pagehide', store.flush);
    return () => {
      window.removeEventListener('pagehide', store.flush);
      store.flush();
    };
  }, [store]);

  const scene = findScene(scenes, sceneId);
  const sectionCount = scene ? (listSections(scenes, scene)[placeOfStep(scene, step).section]?.count ?? 0) : 0;
  useEffect(() => {
    // 나누라고 강요하지 않는다. 한 번만 알려 준다
    if (hasTippedRef.current || sectionCount <= SECTION_TIP_COUNT) return;
    hasTippedRef.current = true;
    setSectionTip(SECTION_TIP);
  }, [sectionCount]);

  const keepStage = useCallback((created: BuildStage | null) => {
    stageRef.current = created;
    setStage(created);
    setHasStage(created !== null);
  }, []);

  const changeFilter = useCallback((next: BrickFilter) => {
    // 새로고침해도 남고, 뒤로 가기에는 쌓지 않는다
    window.history.replaceState(null, '', `${window.location.pathname}${writeFilter(next)}`);
    setFilter(next);
  }, []);

  const sceneBounds = (): Box | null => {
    const world = workbench.currentWorld();
    const solids = [...world.solids.values()];
    if (solids.length > 0) return boundsOfBoxes(solids.map(({ bounds }) => bounds));
    return world.hasFloor ? null : GRID_BOUNDS;
  };

  const openInstructions = () => {
    const scenesOf = workbench.instructionScenes();
    const hasBricks = [...scenesOf.worldOf(MAIN_SCENE).solids.values()].some(({ isGround }) => !isGround);
    if (!hasBricks) {
      setNotice(EMPTY_MESSAGE);
      return;
    }
    setNotice('');
    setOpened({ source: { scenes, ...scenesOf }, angle: stageRef.current?.getAngle() ?? { yaw: 0.56, pitch: 0.56 } });
  };

  const heldAssembly = state.held ? assemblyIdOf(state.held) : null;
  const heldName =
    heldAssembly !== null
      ? (findScene(scenes, heldAssembly)?.name ?? null)
      : state.held
        ? (findBrickPart(state.held)?.name ?? null)
        : null;
  const isAssemblyScene = sceneId !== MAIN_SCENE;
  const isEmptyScene = (scene?.bricks.length ?? 0) === 0;
  const isFresh = total <= 1;
  const startHint = isAssemblyScene && isEmptyScene ? MESSAGES.firstInAssembly : MESSAGES.start;
  const hint =
    ((isFresh || (isAssemblyScene && isEmptyScene)) && heldName ? startHint : heldName) ??
    (state.selected !== null ? '고른 브릭으로 할 일을 골라 주세요' : '부품을 고르거나 브릭을 눌러 보세요');
  const isEnglishHint = heldName !== null && heldAssembly === null && hint === heldName;
  const message =
    (hasStage ? '' : NO_3D_MESSAGE) ||
    state.question ||
    notice ||
    state.message ||
    (isSaved ? '' : UNSAVED_MESSAGE) ||
    // 알려 주기만 하는 말이라 다른 안내를 가리지 않는다
    sectionTip;
  const isEmptyHint = state.held === null && state.selected === null;
  const isBusy = !state.isReady;

  const instructionButton = (
    <Button size="lg" className="w-full" isDisabled={isBusy} onClick={openInstructions}>
      설명서 만들기
    </Button>
  );

  return (
    <>
      <div className="flex items-end justify-between gap-6">
        <div>
          <PageTitle>브릭 쌓기</PageTitle>
          <p className="text-secondary mt-2 hidden md:block">마음껏 쌓고 설명서로 저장하세요.</p>
        </div>
        <p className="font-number text-16 md:text-20 shrink-0 font-extrabold whitespace-nowrap">
          <span className="font-sans">브릭</span> {total.toLocaleString('ko-KR')}
          <span className="font-sans">개</span>
        </p>
      </div>

      <div className="mt-3 md:mt-5 md:grid md:h-[clamp(600px,calc(100dvh-220px),720px)] md:grid-cols-[minmax(0,640fr)_minmax(0,372fr)] md:gap-5">
        {/* 좁은 화면에서는 장면이 위에 붙어 있다. 목록을 내려도 쌓는 모습이 보인다 */}
        <div className="bg-default sticky top-0 z-10 pb-2 md:static md:contents md:pb-0">
          <section
            aria-label="쌓는 곳"
            className="bg-surface-card flex flex-col rounded-xl md:h-full md:min-h-0 md:p-4"
          >
            <SceneBar
              chips={listSceneChips(scenes)}
              sceneId={sceneId}
              isDisabled={isBusy}
              onOpen={workbench.openScene}
              onAdd={() => addAssemblyScene(store)}
            />
            {/* 줄을 장면 안에 겹쳐 놓지 않는다. 겹치면 브릭을 겨냥하는 손가락이 줄을 누른다 */}
            <div className="bg-surface-photo relative mt-2 h-[260px] shrink-0 overflow-hidden rounded-xl md:h-auto md:min-h-0 md:flex-1 md:shrink md:rounded-lg [@media(max-height:699px)]:h-[200px] md:[@media(max-height:699px)]:h-auto">
              <BuildScene
                workbench={workbench}
                onReady={keepStage}
                bounds={state.isReady ? sceneBounds() : null}
                // 워크벤치가 장면을 바꾼 뒤의 번호라야 새 장면의 크기로 물러난다
                fitKey={state.sceneId}
              />
              <div className="absolute top-2 right-[104px] left-2 flex [scrollbar-width:none] gap-2 overflow-x-auto">
                {isAssemblyScene && scene ? (
                  <AssemblyActions
                    store={store}
                    scene={scene}
                    isPlaced={isPlaced(scenes, scene.id)}
                    onAttach={workbench.holdAssembly}
                    onMessage={setNotice}
                  />
                ) : null}
                <div className="flex shrink-0 gap-1">
                  <IconButton icon="undo" label="되돌리기" isDisabled={!canUndo} onClick={store.undo} />
                  <IconButton icon="redo" label="다시 하기" isDisabled={!canRedo} onClick={store.redo} />
                </div>
              </div>
              <div className="absolute top-2 right-2 flex gap-1">
                <IconButton
                  icon="aim"
                  label="처음 각도로 보기"
                  onClick={() => {
                    const bounds = sceneBounds();
                    if (bounds) stage?.fit(bounds);
                  }}
                />
                <IconButton icon="restart" label="새로 시작" onClick={store.startOver} />
              </div>
              <div className="absolute inset-x-2 bottom-2 flex [scrollbar-width:none] justify-center overflow-x-auto">
                <HandButtons workbench={workbench} state={state} />
              </div>
            </div>
            <div className="mt-2">
              {scene ? (
                <StepBar
                  store={store}
                  scene={scene}
                  step={step}
                  hidesOthers={hidesOthers}
                  selectedStep={state.selectedStep}
                  isDisabled={isBusy}
                />
              ) : (
                <div className="h-11" />
              )}
            </div>
            <p
              lang={isEnglishHint ? 'en' : undefined}
              className={`text-14 mt-3 hidden truncate text-center md:block ${isEmptyHint ? 'text-secondary' : 'font-bold'}`}
            >
              {hint}
            </p>
            <p
              role="status"
              className={message ? 'text-14 bg-default mt-2 hidden rounded-md px-3 py-2 font-bold md:block' : 'sr-only'}
            >
              {message}
            </p>
            <div className="mt-3 hidden md:block">{instructionButton}</div>
          </section>
          <p
            lang={isEnglishHint && !message ? 'en' : undefined}
            className="text-14 mt-2 truncate text-center font-bold md:hidden"
          >
            {message || hint}
          </p>
        </div>

        <section
          aria-label="부품 고르기"
          className="bg-surface-card mt-3 rounded-xl p-4 md:mt-0 md:flex md:min-h-0 md:flex-col"
        >
          <BrickPicker
            filter={filter}
            onFilterChange={changeFilter}
            picked={state.picked}
            onPick={(id) => void workbench.pick(id)}
            color={color}
            onColorChange={workbench.setColor}
            onMessage={setNotice}
          />
        </section>

        <div className="sticky bottom-3 z-10 mt-3 md:hidden">{instructionButton}</div>
      </div>
      <p className="sr-only" aria-live="polite">
        {state.announcement}
      </p>
      {opened ? (
        <InstructionDialog source={opened.source} angle={opened.angle} onClose={() => setOpened(null)} />
      ) : null}
    </>
  );
}
