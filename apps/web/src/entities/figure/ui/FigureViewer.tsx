'use client';

import { cn } from 'design-system';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import type { FigurePicks } from '../model/design';
import { createFigureStage, type BodyArea, type FigureStage } from '../lib/figureStage';
import type { TorsoSheet } from '../lib/torsoSheet';
import { dressFigure, isOnBack, loadParts, type LoadedParts } from '../lib/wearParts';

interface FigureViewerProps {
  sheet: TorsoSheet;
  picks: FigurePicks;
  /** 방금 고른 부품을 받지 못했으면 전에 고른 것을 준다. 저장해 둔 부품이면 null 이고 고른 것은 그대로 둔다 */
  onLoadFailed: (previous: FigurePicks['parts'] | null) => void;
  onReady: (stage: FigureStage) => void;
  /** 끌지 않고 누르기만 했을 때 */
  onTap: (area: BodyArea) => void;
}

/** 손가락은 가만히 눌러도 조금 움직인다 */
const TAP_RANGE = 6;

/** 방금 단 것 중에 등 쪽에 있는 것이 있나 */
const hasNewOnBack = (loaded: LoadedParts, worn: LoadedParts) =>
  (['neck', 'hips'] as const).some(
    (slot) => loaded[slot]?.id !== worn[slot]?.id && isOnBack(loaded[slot]?.pieces ?? []),
  );

export function FigureViewer({ sheet, picks, onLoadFailed, onReady, onTap }: FigureViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<FigureStage | null>(null);
  const wornRef = useRef<LoadedParts>({});
  /** 마지막으로 문제없이 보여 준 부품. 처음에는 저장해 둔 것이다 */
  const settledPartsRef = useRef<FigurePicks['parts'] | null>(null);
  const hasShownRef = useRef(false);
  const pressedAtRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;
    const created = createFigureStage(containerRef.current, sheet);
    hasShownRef.current = false;
    setStage(created);
    onReady(created);
    return () => created.dispose();
  }, [sheet, onReady]);

  useEffect(() => {
    if (!stage) return;
    // 받는 사이에 다른 것을 누르면 마지막에 누른 것만 입는다
    let isLatest = true;
    const show = (loaded: LoadedParts) => {
      const worn = wornRef.current;
      const isFirst = !hasShownRef.current;
      wornRef.current = loaded;
      hasShownRef.current = true;
      stage.show(dressFigure(picks, loaded), picks.face, { isLeaping: !isFirst });
      if (isFirst) return;
      // 등에 멘 것은 앞에서 보이지 않는다. 방금 멨으면 돌려서 보여 준다
      if (hasNewOnBack(loaded, worn)) stage.faceBack();
      else stage.faceFront();
    };
    const settled = settledPartsRef.current;
    const dressing = loadParts(picks.parts).then(({ loaded, failed }) => {
      if (!isLatest) return;
      const hasNewFailure = settled !== null && failed.some((slot) => picks.parts[slot] !== settled[slot]);
      if (hasNewFailure) {
        onLoadFailed(settled);
        return;
      }
      settledPartsRef.current = picks.parts;
      show(loaded);
      if (failed.length > 0) onLoadFailed(null);
    });
    stage.waitFor(dressing);
    return () => {
      isLatest = false;
    };
  }, [stage, picks, onLoadFailed]);

  const canTurn = stage?.canTurn ?? true;
  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    pressedAtRef.current = { x: event.clientX, y: event.clientY };
    if (canTurn) stage?.grab(event.clientX);
  };
  const handlePointerUp = (event: PointerEvent) => {
    stage?.release();
    const pressedAt = pressedAtRef.current;
    pressedAtRef.current = null;
    if (!stage || !pressedAt) return;
    const moved = Math.hypot(event.clientX - pressedAt.x, event.clientY - pressedAt.y);
    if (moved < TAP_RANGE) onTap(stage.areaAt(event.clientX, event.clientY));
  };
  const handlePointerCancel = () => {
    pressedAtRef.current = null;
    stage?.release();
  };
  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stage?.nudge(event.key === 'ArrowLeft' ? -1 : 1);
  };

  return (
    <div
      ref={containerRef}
      // 화살표로 돌리는 자리다. 화면 읽기 프로그램이 화살표를 가로채지 않게 한다
      role={canTurn ? 'application' : 'img'}
      aria-label={`지금까지 만든 피겨${canTurn ? '. 왼쪽과 오른쪽 화살표로 돌려요' : ''}`}
      tabIndex={canTurn ? 0 : undefined}
      onPointerDown={handlePointerDown}
      onPointerMove={(event) => stage?.drag(event.clientX)}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onKeyDown={canTurn ? handleKeyDown : undefined}
      className={cn(
        'outline-focus size-full touch-pan-y rounded-lg -outline-offset-3 select-none focus-visible:outline-3',
        canTurn ? 'cursor-grab active:cursor-grabbing' : 'cursor-pointer',
      )}
    />
  );
}
