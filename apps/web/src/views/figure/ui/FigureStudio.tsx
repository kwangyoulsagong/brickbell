'use client';

import { Button, cn } from 'design-system';
import { useSearchParams } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  createDesignStore,
  createTorsoSheet,
  FIGURE_FONT,
  FigureViewer,
  type FigurePicks,
  type FigureStage,
} from '@/entities/figure';
import { TorsoEditor } from '@/features/draw-torso';
import { CardDialog, drawCard } from '@/features/make-card';
import { IconButton, PageTitle } from '@/shared/ui';
import { readTab, STUDIO_TABS, tabForArea, type StudioTab } from '../model/studioTabs';
import { useUndoKeys } from '../lib/useUndoKeys';
import { PANEL_ID, StudioTabs } from './StudioTabs';
import { TabPanel } from './TabPanel';

const UNSAVED_MESSAGE = '이 기기에 저장할 수 없어요. 나가기 전에 카드로 저장해 주세요';

export function FigureStudio({ todaysTheme }: { todaysTheme: string }) {
  const [store] = useState(() => createDesignStore(todaysTheme));
  const [sheet] = useState(createTorsoSheet);
  const design = useSyncExternalStore(store.subscribe, store.getState, store.getServerState);
  const { operations, picks, theme, isSaved, canUndo, canRedo } = design;

  const stageRef = useRef<FigureStage | null>(null);
  const tab = readTab(useSearchParams().get('tab'));
  const [message, setMessage] = useState('');
  const [card, setCard] = useState<Blob | null>(null);
  const [isMakingCard, setIsMakingCard] = useState(false);

  useUndoKeys(store);

  useEffect(() => {
    sheet.setOperations(operations);
    stageRef.current?.faceFront();
  }, [sheet, operations]);

  useEffect(() => {
    const words = operations.map((operation) => (operation.type === 'word' ? operation.word : '')).join('');
    if (!words) return;
    let isLatest = true;
    document.fonts.load(`800 100px ${FIGURE_FONT}`, words).then(
      (fonts) => {
        if (isLatest && fonts.length > 0) sheet.redraw();
      },
      () => {
        // 글꼴을 못 받으면 기기의 글꼴로 이미 그려져 있다
      },
    );
    return () => {
      isLatest = false;
    };
  }, [sheet, operations]);

  useEffect(() => {
    window.addEventListener('pagehide', store.flush);
    return () => {
      window.removeEventListener('pagehide', store.flush);
      store.flush();
    };
  }, [store]);

  const keepStage = useCallback((stage: FigureStage) => {
    stageRef.current = stage;
  }, []);
  const restoreWorn = useCallback(
    (previous: FigurePicks['parts'] | null) => {
      if (previous) store.restoreParts(previous);
      setMessage(
        previous ? '부품을 불러오지 못했어요. 다시 눌러 주세요' : '부품을 불러오지 못했어요. 새로고침해 주세요',
      );
    },
    [store],
  );

  const openTab = (next: StudioTab) => {
    // 새로고침해도 하던 곳이 열린다. 뒤로 가기에는 쌓지 않는다
    window.history.replaceState(null, '', `?tab=${next}`);
    setMessage('');
  };

  const makeCard = async () => {
    if (operations.length === 0) {
      openTab('torso');
      setMessage('상체에 무엇이든 하나 그려 주세요');
      return;
    }
    if (!stageRef.current) return;
    setMessage('');
    setIsMakingCard(true);
    try {
      const figure = await stageRef.current.takePicture();
      // 사진을 찍는 사이에 바뀌었을 수 있다. 사진과 같은 때의 것을 적는다
      setCard(await drawCard({ design: store.getState(), figure }));
    } catch {
      setMessage('카드를 만들지 못했어요. 다시 눌러 주세요');
    } finally {
      setIsMakingCard(false);
    }
  };

  const notice = message || (isSaved ? '' : UNSAVED_MESSAGE);

  return (
    <>
      <div className="flex flex-col gap-2 md:flex-row md:items-end md:justify-between md:gap-6">
        <div>
          <PageTitle>내 피겨 만들기</PageTitle>
          <p className="text-secondary mt-2 hidden md:block">마음껏 만들고 카드로 저장하세요.</p>
        </div>
        <div className="flex min-w-0 items-center justify-between gap-3 md:justify-end">
          <div className="min-w-0 md:text-right">
            <p className="text-13 text-secondary leading-[18px]">오늘의 주제</p>
            <p className="text-16 md:text-20 truncate leading-[26px] font-extrabold tracking-[-0.025em]">{theme}</p>
          </div>
          <Button variant="secondary" className="shrink-0" onClick={() => store.rollTheme()}>
            다시 뽑기
          </Button>
        </div>
      </div>

      <div className="mt-3 md:mt-5 md:grid md:h-[clamp(600px,calc(100dvh-220px),720px)] md:grid-cols-[minmax(0,440fr)_minmax(0,572fr)] md:gap-5">
        {/* 좁은 화면에서는 피겨와 탭이 함께 위에 붙어 있다. 목록을 내려도 바뀌는 모습이 보인다 */}
        <div className="bg-default sticky top-0 z-10 md:static md:contents">
          <section
            aria-label="만든 모습"
            className="bg-surface-card relative h-[196px] rounded-xl md:col-start-1 md:row-start-1 md:flex md:h-full md:min-h-0 md:flex-col md:p-4"
          >
            <div className="h-full md:h-auto md:min-h-0 md:flex-1">
              <FigureViewer
                sheet={sheet}
                picks={picks}
                onLoadFailed={restoreWorn}
                onReady={keepStage}
                onTap={(area) => openTab(tabForArea(area, picks))}
              />
            </div>
            <div className="absolute top-2 left-2 flex flex-col gap-0.5 md:top-4 md:left-4 md:flex-row">
              <IconButton icon="undo" label="되돌리기" isDisabled={!canUndo} onClick={store.undo} />
              <IconButton icon="redo" label="다시 하기" isDisabled={!canRedo} onClick={store.redo} />
            </div>
            <div className="absolute top-2 right-2 md:top-4 md:right-4">
              <IconButton icon="shuffle" label="아무거나 입히기" onClick={() => store.dressRandomly()} />
            </div>
            <p className="text-13 text-secondary hidden text-center md:block">끌어서 돌리고, 바꿀 곳을 눌러 보세요</p>
            <div className="mt-3 hidden md:block">
              <MakeCardButton notice={notice} isLoading={isMakingCard} onClick={() => void makeCard()} />
            </div>
          </section>
          <div className="py-2 md:hidden">
            <StudioTabs selected={tab} onSelect={openTab} />
          </div>
        </div>

        <section className="bg-surface-card flex flex-col rounded-xl p-4 md:col-start-2 md:row-start-1 md:min-h-0">
          <div className="mb-4 hidden shrink-0 md:block">
            <StudioTabs selected={tab} onSelect={openTab} />
          </div>
          <div
            id={PANEL_ID}
            role="tabpanel"
            aria-label={STUDIO_TABS.find(({ id }) => id === tab)?.label}
            className="md:min-h-0 md:flex-1"
          >
            {/* 쓰던 붓과 색이 남아 있게 그리기는 감추기만 한다 */}
            <div hidden={tab !== 'torso'}>
              <TorsoEditor store={store} sheet={sheet} operations={operations} onMessage={setMessage} />
            </div>
            {tab === 'torso' ? null : <TabPanel key={tab} tab={tab} store={store} picks={picks} />}
          </div>
        </section>

        {/* 그릴 때는 띄우지 않는다. 키가 작은 휴대폰에서 종이를 덮어 손가락이 버튼에 닿는다 */}
        <div className={cn('mt-3 md:hidden', tab === 'torso' ? '' : 'sticky bottom-3 z-10')}>
          <MakeCardButton notice={notice} isLoading={isMakingCard} onClick={() => void makeCard()} />
        </div>
      </div>
      {card ? <CardDialog card={card} theme={theme} onClose={() => setCard(null)} /> : null}
    </>
  );
}

interface MakeCardButtonProps {
  notice: string;
  isLoading: boolean;
  onClick: () => void;
}

function MakeCardButton({ notice, isLoading, onClick }: MakeCardButtonProps) {
  return (
    <>
      <p
        role="status" // 비어 있어도 자리는 남겨 둔다. 감췄다가 나타나면 화면 읽기 프로그램이 읽지 않는다
        className={notice ? 'bg-default text-14 mb-2 rounded-md px-3 py-2 font-bold' : 'sr-only'}
      >
        {notice}
      </p>
      <Button size="lg" className="w-full" isLoading={isLoading} onClick={onClick}>
        카드 만들기
      </Button>
    </>
  );
}
