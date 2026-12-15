'use client';

import { Button } from 'design-system';
import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { createBuildStage, findBrickPart, findColor, type BuildStage, type BuildWorld } from '@/entities/brick';
import { IconButton } from '@/shared/ui';
import { COPY } from '../lib/drawPages';
import { makePdf } from '../lib/savePdf';
import { drawStep, makeInstructions } from '../model/instructions';
import { PartThumb, Tints } from './PartThumb';

interface InstructionDialogProps {
  world: BuildWorld;
  /** 만든 사람이 보던 각도 */
  angle: { yaw: number; pitch: number };
  onClose: () => void;
}

const FILE_NAME = '브릭 설명서.pdf';
const PDF_FAILED = '설명서를 저장하지 못했어요. 다시 눌러 주세요';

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

export function InstructionDialog({ world, angle, onClose }: InstructionDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const instructions = useMemo(() => makeInstructions(world, angle), [world, angle]);
  const { steps, parts, bounds, brickCount } = instructions;
  const [index, setIndex] = useState(0);
  const [stage, setStage] = useState<BuildStage | null>(null);
  const [progress, setProgress] = useState<{ done: number; total: number } | null>(null);
  const [message, setMessage] = useState('');
  const cancelledRef = useRef(false);
  const step = steps[index];

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    if (!stage || !step) return;
    stage.show('still', drawStep(world, step));
    stage.fit(bounds, step.angle);
  }, [stage, step, world, bounds]);

  const savePdf = async () => {
    if (!stage || progress) return;
    cancelledRef.current = false;
    setMessage('');
    const drawPicture = (stepIndex: number | null, width: number, height: number) => {
      const shown = stepIndex === null ? null : steps[stepIndex];
      const last = steps.at(-1);
      if (shown) stage.show('still', drawStep(world, shown));
      else if (last) stage.show('still', drawStep(world, { ...last, bricks: [] }));
      return stage.takePicture(width, height, bounds, shown?.angle ?? angle);
    };
    try {
      const pdf = await makePdf(instructions, drawPicture, setProgress, () => cancelledRef.current);
      if (pdf) {
        const link = Object.assign(document.createElement('a'), {
          href: URL.createObjectURL(pdf),
          download: FILE_NAME,
        });
        link.click();
        setTimeout(() => URL.revokeObjectURL(link.href), 0);
      }
    } catch {
      setMessage(PDF_FAILED);
    } finally {
      setProgress(null);
      if (step) stage.show('still', drawStep(world, step));
    }
  };

  const colors = parts.map(({ color }) => color);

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
          <p className="font-number text-16 font-bold" aria-live="polite">
            {index + 1} / {steps.length}
          </p>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto pb-4 md:grid md:grid-cols-[600px_minmax(0,1fr)] md:gap-6 md:overflow-hidden">
          <section aria-label={`${index + 1}단계`} className="md:flex md:min-h-0 md:flex-col">
            <div className="bg-surface-photo relative aspect-[4/3] w-full overflow-hidden rounded-xl md:w-[600px]">
              <StepPicture onReady={setStage} />
              <p className="font-number text-28 md:text-38 pointer-events-none absolute top-3 left-4 leading-none font-extrabold text-[#191f28]">
                {index + 1}
              </p>
              <p className="text-14 pointer-events-none absolute top-3 right-4 font-bold text-[#4e5968]">
                브릭 {step?.bricks.length ?? 0}개{step?.isTurned ? ` · ${COPY.turned}` : ''}
              </p>
            </div>
            <ul aria-label="이번 단계에 쓰는 부품" className="mt-3 flex flex-wrap gap-2">
              {step?.parts.map(({ part, color, count }) => (
                <li key={`${part} ${color}`} className="flex items-center gap-1">
                  <PartThumb part={part} color={color} size={48} />
                  <span className="font-number text-14 font-bold">×{count}</span>
                </li>
              ))}
            </ul>
            <div className="mt-3 flex gap-2">
              <Button
                variant="secondary"
                className="flex-1"
                isDisabled={index === 0}
                onClick={() => setIndex(index - 1)}
              >
                이전
              </Button>
              <Button
                variant="secondary"
                className="flex-1"
                isDisabled={index >= steps.length - 1}
                onClick={() => setIndex(index + 1)}
              >
                다음
              </Button>
            </div>
          </section>

          <section aria-labelledby="part-list-title" className="mt-8 md:mt-0 md:min-h-0 md:overflow-y-auto">
            <h3 id="part-list-title" className="text-20 font-extrabold">
              부품표
            </h3>
            <p className="text-14 text-secondary mt-1">모두 {brickCount.toLocaleString('ko-KR')}개</p>
            <ul className="mt-3 flex flex-col">
              {parts.map(({ part, color, count }) => (
                <li key={`${part} ${color}`} className="border-default flex items-center gap-3 border-b py-2">
                  <PartThumb part={part} color={color} size={56} />
                  <div className="min-w-0 flex-1">
                    <p lang="en" className="text-14 line-clamp-2 font-bold">
                      {findBrickPart(part)?.name ?? part}
                    </p>
                    <p lang="en" className="text-13 text-secondary">
                      {findColor(color)?.name}
                    </p>
                  </div>
                  <span className="font-number text-16 shrink-0 font-extrabold">×{count}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="bg-default sticky bottom-0 shrink-0 pt-2 pb-3">
          <p role="status" className={message ? 'text-14 mb-2 font-bold' : 'sr-only'}>
            {message}
          </p>
          <div className="flex gap-2">
            <Button
              size="lg"
              className="flex-1"
              isDisabled={!stage || progress !== null}
              onClick={() => void savePdf()}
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
