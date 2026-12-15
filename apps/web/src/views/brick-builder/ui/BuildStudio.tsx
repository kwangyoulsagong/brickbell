'use client';

import { Button } from 'design-system';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { boundsOfBoxes, createBuildStore, findBrickPart, type BuildStage } from '@/entities/brick';
import { InstructionDialog } from '@/features/make-instructions';
import { BrickPicker, readFilter, writeFilter, type BrickFilter } from '@/features/pick-bricks';
import { BuildScene, HandButtons, MESSAGES } from '@/features/place-brick';
import { useUndoKeys } from '@/shared/lib';
import { IconButton, PageTitle } from '@/shared/ui';
import { useWorkbench } from '../lib/useWorkbench';

const UNSAVED_MESSAGE = '이 기기에 저장할 수 없어요. 나가기 전에 설명서로 저장해 주세요';
const NO_3D_MESSAGE = '이 기기에서는 3D 를 볼 수 없어요. 다른 브라우저로 열어 주세요';
const EMPTY_MESSAGE = '브릭을 하나 이상 놓아 주세요';

/** 주소는 이 화면이 replaceState 로만 바꾼다. 따로 알릴 일이 없다 */
const keepStill = () => () => {};

export function BuildStudio() {
  const [store] = useState(createBuildStore);
  const { bricks, color, isSaved, canUndo, canRedo } = useSyncExternalStore(
    store.subscribe,
    store.getState,
    store.getServerState,
  );
  const { workbench, state } = useWorkbench(store);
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
  const [angle, setAngle] = useState<{ yaw: number; pitch: number } | null>(null);
  const stageRef = useRef<BuildStage | null>(null);

  useUndoKeys(store);

  useEffect(() => {
    window.addEventListener('pagehide', store.flush);
    return () => {
      window.removeEventListener('pagehide', store.flush);
      store.flush();
    };
  }, [store]);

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

  const groundBounds = () => {
    const solids = [...workbench.world.solids.values()];
    return solids.length > 0 ? boundsOfBoxes(solids.map(({ bounds }) => bounds)) : null;
  };

  const openInstructions = () => {
    const hasBricks = [...workbench.world.solids.values()].some(({ isGround }) => !isGround);
    if (!hasBricks) {
      setNotice(EMPTY_MESSAGE);
      return;
    }
    setNotice('');
    setAngle(stageRef.current?.getAngle() ?? { yaw: 0.56, pitch: 0.56 });
  };

  const heldName = state.held ? findBrickPart(state.held)?.name : null;
  const isFresh = bricks.length <= 1;
  const hint =
    (isFresh && heldName ? MESSAGES.start : heldName) ??
    (state.selected !== null ? '고른 브릭으로 할 일을 골라 주세요' : '부품을 고르거나 브릭을 눌러 보세요');
  const message = (hasStage ? '' : NO_3D_MESSAGE) || notice || state.message || (isSaved ? '' : UNSAVED_MESSAGE);
  const isEmptyHint = state.held === null && state.selected === null;

  const instructionButton = (
    <Button size="lg" className="w-full" isDisabled={!state.isReady} onClick={openInstructions}>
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
          <span className="font-sans">브릭</span> {bricks.length.toLocaleString('ko-KR')}
          <span className="font-sans">개</span>
        </p>
      </div>

      <div className="mt-3 md:mt-5 md:grid md:h-[clamp(600px,calc(100dvh-220px),720px)] md:grid-cols-[minmax(0,640fr)_minmax(0,372fr)] md:gap-5">
        {/* 좁은 화면에서는 장면이 위에 붙어 있다. 목록을 내려도 쌓는 모습이 보인다 */}
        <div className="bg-default sticky top-0 z-10 pb-2 md:static md:contents md:pb-0">
          <section
            aria-label="쌓는 곳"
            className="bg-surface-card flex h-[300px] flex-col rounded-xl md:h-full md:min-h-0 md:p-4 [@media(max-height:699px)]:h-[240px]"
          >
            <div className="bg-surface-photo relative min-h-0 flex-1 overflow-hidden rounded-xl md:rounded-lg">
              <BuildScene workbench={workbench} onReady={keepStage} bounds={state.isReady ? groundBounds() : null} />
              <div className="absolute top-2 left-2 flex gap-1">
                <IconButton icon="undo" label="되돌리기" isDisabled={!canUndo} onClick={store.undo} />
                <IconButton icon="redo" label="다시 하기" isDisabled={!canRedo} onClick={store.redo} />
              </div>
              <div className="absolute top-2 right-2 flex gap-1">
                <IconButton
                  icon="aim"
                  label="처음 각도로 보기"
                  onClick={() => {
                    const bounds = groundBounds();
                    if (bounds) stage?.fit(bounds);
                  }}
                />
                <IconButton icon="restart" label="새로 시작" onClick={store.startOver} />
              </div>
              <div className="absolute inset-x-2 bottom-2 flex [scrollbar-width:none] justify-center overflow-x-auto">
                <HandButtons workbench={workbench} state={state} />
              </div>
            </div>
            <p
              lang={heldName && !isFresh ? 'en' : undefined}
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
            lang={heldName && !isFresh ? 'en' : undefined}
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
      {angle ? <InstructionDialog world={workbench.world} angle={angle} onClose={() => setAngle(null)} /> : null}
    </>
  );
}
