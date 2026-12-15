'use client';

import { Button, cn } from 'design-system';
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type PointerEvent } from 'react';
import { assemblyIdOf, createBuildStage, type BuildStage, type PartCount } from '@/entities/brick';
import { IconButton } from '@/shared/ui';
import { CALLOUT, calloutSide, COPY, type RenderedPicture } from '../lib/drawPages';
import { outlineOf, overlayOf, screenBoxOf, type Overlay, type Point } from '../lib/overlay';
import { makePdf } from '../lib/savePdf';
import { createStageRenderer, type StageRenderer } from '../lib/stageRenderer';
import {
  drawPicture,
  finishedPicture,
  freshBodyOf,
  insertsOf,
  type Angle,
  type Blink,
  type InstructionScenes,
} from '../model/instructions';
import { lastPageOf, pageIndexOf, readLastPage, writeLastPage } from '../model/lastPage';
import {
  freshBricks,
  partsOfPicture,
  planInstructions,
  type InstructionPage,
  type InstructionPlan,
  type InstructionSource,
} from '../model/plan';
import { CalloutBox } from './CalloutBox';
import { PartsList } from './PartsList';
import { PartThumb, Tints } from './PartThumb';
import { PdfChoice } from './PdfChoice';
import { PictureOverlay } from './PictureOverlay';

interface InstructionDialogProps {
  source: InstructionSource & InstructionScenes;
  /** 만든 사람이 보던 각도 */
  angle: Angle;
  onClose: () => void;
}

const FILE_NAME = '브릭 설명서';
const PDF_FAILED = '설명서를 저장하지 못했어요. 다시 눌러 주세요';
const NO_OVERLAY: Overlay = { outlines: [], arrows: [] };
/** 두 번 깜빡여 0.5초. 결과를 알리는 움직임은 0.5초를 넘지 않는다 (microinteraction.md) */
const BLINK_MILLISECONDS = 120;
const BLINK_TOGGLES = 4;
/** 움직임 줄이기를 켜면 깜빡이지 않고 이만큼 윤곽만 굵게 두른다 */
const EMPHASIS_MILLISECONDS = 1000;
const WIDE_QUERY = '(min-width: 768px)';
const REDUCED_MOTION_QUERY = '(prefers-reduced-motion: reduce)';
const ASSEMBLY_THUMB = 96;
/** 작은 창은 단계 번호 아래에 둔다. 번호(38)와 덩어리 머리글(16 + 8) 밑으로 12 띄운 자리다 */
const CALLOUT_TOP = 88;

function StepPicture({ onReady }: { onReady: (stage: BuildStage | null) => void }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<BuildStage | null>(null);
  const pressRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const stage = createBuildStage(containerRef.current);
    stageRef.current = stage;
    onReady(stage.canDraw ? stage : null);
    return () => {
      stageRef.current = null;
      stage.dispose();
    };
  }, [onReady]);

  const handleMove = (event: PointerEvent) => {
    const press = pressRef.current;
    if (!press) return;
    stageRef.current?.orbit(event.clientX - press.x, event.clientY - press.y);
    pressRef.current = { x: event.clientX, y: event.clientY };
  };

  return (
    <div
      ref={containerRef}
      role="img"
      aria-label="이번 단계의 모습. 끌어서 돌려 볼 수 있어요"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        pressRef.current = { x: event.clientX, y: event.clientY };
      }}
      onPointerMove={handleMove}
      onPointerUp={() => (pressRef.current = null)}
      onPointerCancel={() => (pressRef.current = null)}
      className="size-full cursor-grab touch-none active:cursor-grabbing"
    />
  );
}

/** 화면 폭과 움직임 줄이기. 서버에서는 좁고 움직이는 화면으로 본다 */
const useMedia = (query: string) =>
  useSyncExternalStore(
    (onChange) => {
      const media = window.matchMedia(query);
      media.addEventListener('change', onChange);
      return () => media.removeEventListener('change', onChange);
    },
    () => window.matchMedia(query).matches,
    () => false,
  );

interface Callouts {
  name: string;
  count: number;
  pictures: string[];
}

/** 이번 장의 작은 창 그림과 덩어리 그림. 그린 뒤에는 이번 장을 다시 보여 준다 */
function drawExtras(
  renderer: StageRenderer,
  page: InstructionPage,
  plan: InstructionPlan,
  worldOf: InstructionScenes['worldOf'],
  known: Map<number, string>,
) {
  if (page.kind !== 'step') return { callouts: [], assemblies: new Map(known) };
  const ratio = window.devicePixelRatio || 1;
  const toUrl = (rendered: RenderedPicture) => rendered.canvas.toDataURL('image/png');
  const callouts = page.callouts.map(({ name, count, steps }) => ({
    name,
    count,
    pictures: steps.map((picture) =>
      toUrl(renderer.render(picture, 'step', Math.round(CALLOUT.width * ratio), Math.round(CALLOUT.height * ratio))),
    ),
  }));
  for (const { part } of partsOfStepPage(plan, worldOf, page)) {
    const id = assemblyIdOf(part);
    if (id === null || known.has(id)) continue;
    const size = Math.round(ASSEMBLY_THUMB * ratio);
    known.set(id, toUrl(renderer.render(finishedPicture(plan, id), 'finished', size, size)));
  }
  return { callouts, assemblies: new Map(known) };
}

function partsOfStepPage(
  plan: InstructionPlan,
  worldOf: InstructionScenes['worldOf'],
  page: InstructionPage,
): PartCount[] {
  if (page.kind !== 'step' || page.number === 0) return [];
  return partsOfPicture(plan, worldOf, page.picture);
}

export function InstructionDialog({ source, angle, onClose }: InstructionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const plan = useMemo(() => planInstructions(source), [source]);
  const { pages, sections, brickCount } = plan;
  const [index, setIndex] = useState<number | null>(null);
  const [stage, setStage] = useState<BuildStage | null>(null);
  const [overlay, setOverlay] = useState<Overlay>(NO_OVERLAY);
  const [emphasis, setEmphasis] = useState<Point[][]>([]);
  const [blink, setBlink] = useState<Blink | null>(null);
  const [extras, setExtras] = useState<{ callouts: Callouts[]; assemblies: ReadonlyMap<number, string> }>({
    callouts: [],
    assemblies: new Map(),
  });
  const [side, setSide] = useState<'left' | 'right' | 'below'>('left');
  const [isChoosing, setIsChoosing] = useState(false);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');
  const cancelledRef = useRef(false);
  const blinkTimers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const assemblyPictures = useRef(new Map<number, string>());
  const isWide = useMedia(WIDE_QUERY);
  const isCalm = useMedia(REDUCED_MOTION_QUERY);
  const renderer = useMemo(
    () => (stage ? createStageRenderer(stage, plan, source, angle) : null),
    [stage, plan, source, angle],
  );
  const page = index === null ? undefined : pages[index];
  const sectionSummary = page ? sections[page.section] : undefined;
  const stepParts = page ? partsOfStepPage(plan, source.worldOf, page) : [];
  const isTurned =
    page?.kind === 'step' && page.number > 0 && renderer ? renderer.angleFor(page.picture, 'step').isTurned : false;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  // 마지막에 본 장을 연다. 읽지 못하면 첫 장이다
  useEffect(() => {
    let isActive = true;
    void readLastPage().then((last) => {
      if (isActive) setIndex(pageIndexOf(plan, last));
    });
    return () => {
      isActive = false;
    };
  }, [plan]);

  useEffect(() => {
    if (index !== null) void writeLastPage(lastPageOf(plan, index));
  }, [plan, index]);

  const updateOverlay = useCallback(() => {
    if (!stage || page?.kind !== 'step' || page.number === 0) {
      setOverlay(NO_OVERLAY);
      return;
    }
    const project = stage.projector();
    setOverlay(overlayOf(insertsOf(plan, source, page.picture), project));
  }, [stage, page, plan, source]);

  // 장을 바꾸면 작은 창과 덩어리 그림을 먼저 그리고, 이번 장을 보여 준다
  useEffect(() => {
    if (!stage || !renderer || !page || page.kind === 'parts') return;
    // 그림을 다 그린 다음 프레임에 작은 창과 화살표를 맞춘다. 화면 크기가 정해진 뒤라야 자리가 맞는다
    const frame = requestAnimationFrame(() => {
      // 작은 창과 덩어리 그림을 먼저 그린다. 그리느라 바꾼 장면은 바로 아래에서 이번 장으로 되돌린다
      setExtras(drawExtras(renderer, page, plan, source.worldOf, assemblyPictures.current));
      const style = page.kind === 'cover' ? 'cover' : page.number === 0 ? 'finished' : 'step';
      stage.show('still', drawPicture(plan, source, page.picture, style));
      stage.fit(renderer.bounds(page.picture), renderer.angleFor(page.picture, style));
      updateOverlay();
      if (page.kind !== 'step') return;
      const box = screenBoxOf(freshBodyOf(plan, source, page.picture), stage.projector());
      const steps = Math.max(1, ...page.callouts.map(({ steps: own }) => own.length));
      const width = isWide ? CALLOUT.width : 120;
      const height = isWide ? CALLOUT.height : 90;
      const callout = {
        width: CALLOUT.padding * 2 + steps * width + (steps - 1) * CALLOUT.gap,
        height: CALLOUT.padding * 2 + height,
      };
      const picture = isWide ? { width: 600, height: 450 } : { width: 358, height: 268 };
      setSide(calloutSide(box, callout, picture, CALLOUT_TOP));
    });
    const stopWatching = stage.onLook(updateOverlay);
    return () => {
      cancelAnimationFrame(frame);
      stopWatching();
    };
  }, [stage, renderer, page, plan, source, isWide, updateOverlay]);

  // 깜빡이는 동안만 다시 그린다
  useEffect(() => {
    if (!stage || page?.kind !== 'step' || !blink) return;
    stage.show('still', drawPicture(plan, source, page.picture, 'step', blink));
    return () => stage.show('still', drawPicture(plan, source, page.picture, 'step'));
  }, [stage, page, plan, source, blink]);

  useEffect(() => () => blinkTimers.current.forEach(clearTimeout), []);

  const pointAt = (part: string, color: string) => {
    if (!stage || page?.kind !== 'step') return;
    blinkTimers.current.forEach(clearTimeout);
    if (isCalm) {
      const project = stage.projector();
      const matching = freshBricks(plan, source.worldOf, page.picture).filter(
        (brick) => brick.part === part && brick.color === color,
      );
      const world = source.worldOf(page.picture.sceneId);
      setEmphasis(matching.map(({ key }) => outlineOf(world.solids.get(key)?.body ?? [], project)));
      blinkTimers.current = [setTimeout(() => setEmphasis([]), EMPHASIS_MILLISECONDS)];
      return;
    }
    blinkTimers.current = Array.from({ length: BLINK_TOGGLES }, (_, toggle) =>
      setTimeout(() => setBlink(toggle % 2 === 0 ? { part, color } : null), toggle * BLINK_MILLISECONDS),
    );
  };

  const savePdf = async (section: number | null) => {
    setIsChoosing(false);
    if (!stage || !renderer || progress) return;
    cancelledRef.current = false;
    setMessage('');
    try {
      const pdf = await makePdf({
        plan,
        section,
        render: renderer.render,
        partsOf: (step) => partsOfPicture(plan, source.worldOf, step.picture),
        onProgress: setProgress,
        isCancelled: () => cancelledRef.current,
      });
      if (pdf) {
        const name = section === null ? FILE_NAME : `${FILE_NAME} - ${sections[section]?.name ?? ''}`;
        const link = Object.assign(document.createElement('a'), {
          href: URL.createObjectURL(pdf),
          download: `${name}.pdf`,
        });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 0);
      }
    } catch {
      setMessage(PDF_FAILED);
    } finally {
      setProgress(null);
      // PDF 를 그리느라 바꾼 장면을 이번 장으로 되돌린다
      if (page && page.kind !== 'parts') {
        const style = page.kind === 'cover' ? 'cover' : page.number === 0 ? 'finished' : 'step';
        stage.show('still', drawPicture(plan, source, page.picture, style));
      }
    }
  };

  const colors = sections.flatMap(({ parts }) => parts.map(({ color }) => color));
  const go = (next: number) => setIndex(Math.max(0, Math.min(pages.length - 1, next)));
  const position = index ?? 0;

  return (
    <dialog
      ref={dialogRef}
      onClose={() => {
        cancelledRef.current = true;
        onClose();
      }}
      aria-label="설명서"
      className="bg-default text-primary fixed inset-0 m-0 h-dvh max-h-none w-screen max-w-none p-0"
    >
      <Tints colors={colors} />
      <div className="mx-auto flex h-full max-w-[1080px] flex-col px-4 md:px-6">
        <header className="flex h-14 shrink-0 items-center gap-2 md:h-16">
          <IconButton icon="close" label="닫기" onClick={() => dialogRef.current?.close()} />
          <h2 className="text-20 flex-1 font-extrabold">설명서</h2>
          {sections.length > 1 && sectionSummary ? (
            <p className="text-14 text-secondary max-w-[80px] truncate font-bold md:max-w-[120px]">
              {sectionSummary.name}
            </p>
          ) : null}
          <p className="font-number text-16 font-bold whitespace-nowrap" aria-live="polite">
            {position + 1} / {pages.length}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto pb-4 md:grid md:grid-cols-[600px_minmax(0,1fr)] md:gap-6 md:overflow-hidden">
          <section aria-label={pageLabel(page)} className="md:flex md:min-h-0 md:flex-col md:overflow-y-auto">
            <div
              className={cn(
                'bg-surface-photo relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl md:w-[600px]',
                page?.kind === 'step' && page.assembly ? 'border-default border-2' : '',
                page?.kind === 'parts' ? 'hidden' : '',
              )}
            >
              <StepPicture onReady={setStage} />
              <PictureOverlay overlay={overlay} emphasis={emphasis} isWide={isWide} />
              <PageLabel
                page={page}
                name={sectionSummary?.name ?? ''}
                count={sectionSummary?.brickCount ?? 0}
                parts={stepParts}
                isTurned={isTurned}
              />
              {page?.kind === 'step' && side !== 'below'
                ? extras.callouts.map((callout, order) => (
                    <CalloutBox key={`${callout.name}-${order}`} {...callout} side={side} />
                  ))
                : null}
            </div>
            {page?.kind === 'step' && side === 'below'
              ? extras.callouts.map((callout, order) => (
                  <CalloutBox key={`${callout.name}-${order}`} {...callout} side="below" />
                ))
              : null}
            {page?.kind === 'parts' && sectionSummary ? (
              <PartsList
                title={`${sectionSummary.name}에 쓰는 부품`}
                brickCount={sectionSummary.brickCount}
                parts={sectionSummary.parts}
              />
            ) : null}
            {page?.kind === 'step' && page.number > 0 ? (
              <ul aria-label="이번 단계에 쓰는 부품. 누르면 그림에서 깜빡여요" className="mt-3 flex flex-wrap gap-2">
                {stepParts.map(({ part, color, count }) => {
                  const assemblyId = assemblyIdOf(part);
                  const picture = assemblyId === null ? undefined : extras.assemblies.get(assemblyId);
                  return (
                    <li key={`${part} ${color}`}>
                      <button
                        type="button"
                        onClick={() => pointAt(part, color)}
                        aria-label={`그림에서 찾기, ${count}개`}
                        className="outline-focus flex min-h-11 cursor-pointer items-center gap-1 rounded-md focus-visible:outline-3 focus-visible:outline-offset-2"
                      >
                        {assemblyId === null ? (
                          <PartThumb part={part} color={color} size={48} />
                        ) : (
                          <span className="bg-surface-photo grid size-12 shrink-0 place-items-center rounded-md">
                            {picture ? (
                              // 장면을 그린 그림이라 next/image 로 줄일 것이 없다
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={picture} alt="" className="size-full" />
                            ) : null}
                          </span>
                        )}
                        <span className="font-number text-14 font-bold">×{count}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            ) : null}
            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                isDisabled={position === 0}
                onClick={() => go(position - 1)}
              >
                이전
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                isDisabled={position >= pages.length - 1}
                onClick={() => go(position + 1)}
              >
                다음
              </Button>
            </div>
          </section>

          <section aria-label="부품표" className="mt-8 md:mt-0 md:min-h-0 md:overflow-y-auto">
            {sectionSummary ? (
              <PartsList
                title={sections.length > 1 ? `${sectionSummary.name}에 쓰는 부품` : '부품표'}
                brickCount={sectionSummary.brickCount}
                parts={sectionSummary.parts}
              />
            ) : null}
          </section>
        </div>

        <div className="bg-default sticky bottom-0 shrink-0 pt-2 pb-3">
          {isChoosing ? (
            <PdfChoice
              sections={sections}
              brickCount={brickCount}
              onChoose={(section) => void savePdf(section)}
              onCancel={() => setIsChoosing(false)}
            />
          ) : null}
          <p role="status" className={message ? 'text-14 mb-2 font-bold' : 'sr-only'}>
            {message}
          </p>
          <div className="flex gap-2">
            <Button
              size="lg"
              className="flex-1"
              isDisabled={!renderer || progress !== null}
              onClick={() => (sections.length > 1 ? setIsChoosing(true) : void savePdf(null))}
            >
              {progress ? `만드는 중 ${progress.done} / ${progress.total}` : 'PDF 저장'}
            </Button>
            {progress ? (
              <Button size="lg" variant="secondary" onClick={() => (cancelledRef.current = true)}>
                그만두기
              </Button>
            ) : null}
          </div>
        </div>
      </div>
    </dialog>
  );
}

function pageLabel(page: InstructionPage | undefined): string {
  if (!page) return '설명서';
  if (page.kind === 'cover') return '표지';
  if (page.kind === 'parts') return '부품표';
  return page.number === 0 ? COPY.finished : `${page.number}단계`;
}

/** 그림 왼쪽 위의 글자. 표지는 섹션 이름, 단계는 덩어리 머리글과 번호 */
interface PageLabelProps {
  page: InstructionPage | undefined;
  name: string;
  count: number;
  parts: PartCount[];
  isTurned: boolean;
}

function PageLabel({ page, name, count, parts, isTurned }: PageLabelProps) {
  if (!page || page.kind === 'parts') return null;
  if (page.kind === 'cover') {
    return (
      <div className="pointer-events-none absolute top-3 left-4 text-[#191f28]">
        <p className="text-28 font-extrabold">{name}</p>
        <p className="font-number text-20 font-bold text-[#4e5968]">브릭 {count.toLocaleString('ko-KR')}개</p>
      </div>
    );
  }
  const brickTotal = parts.reduce((sum, { count: own }) => sum + own, 0);
  return (
    <>
      <div className="pointer-events-none absolute top-3 left-4 text-[#191f28]">
        {page.assembly ? (
          <p className="text-16 mb-2 font-bold">
            {page.assembly.name} <span className="font-number">×{page.assembly.count}</span>
          </p>
        ) : null}
        {page.number === 0 ? (
          <p className="text-20 font-extrabold">{COPY.finished}</p>
        ) : (
          <p className="font-number text-28 md:text-38 leading-none font-extrabold">{page.number}</p>
        )}
      </div>
      {page.number > 0 ? (
        <p className="text-14 pointer-events-none absolute top-3 right-4 font-bold text-[#4e5968]">
          브릭 {brickTotal}개{isTurned ? ` · ${COPY.turned}` : ''}
        </p>
      ) : null}
    </>
  );
}
