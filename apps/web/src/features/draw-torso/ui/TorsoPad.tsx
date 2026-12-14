'use client';

import { useEffect, useRef, type KeyboardEvent, type PointerEvent } from 'react';
import { PAD_HEIGHT, PAD_WIDTH, paintTorso, type PadPoint, type TorsoSheet } from '@/entities/figure';

interface TorsoPadProps {
  sheet: TorsoSheet;
  label: string;
  onStart: (point: PadPoint) => void;
  onMove: (point: PadPoint) => void;
  onEnd: () => void;
  /** 키보드로도 놓을 수 있을 때만 준다 */
  onEnter?: () => void;
}

function toPadPoint({ currentTarget, clientX, clientY }: PointerEvent<HTMLCanvasElement>): PadPoint {
  const { left, top, width, height } = currentTarget.getBoundingClientRect();
  return [Math.round(((clientX - left) / width) * PAD_WIDTH), Math.round(((clientY - top) / height) * PAD_HEIGHT)];
}

export function TorsoPad({ sheet, label, onStart, onMove, onEnd, onEnter }: TorsoPadProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context) return;
    let frame = 0;
    const paint = () => {
      frame = 0;
      context.clearRect(0, 0, PAD_WIDTH, PAD_HEIGHT);
      paintTorso(context, () => sheet.paint(context), { hasGuide: true });
    };
    const request = () => {
      frame ||= requestAnimationFrame(paint);
    };
    request();
    const unsubscribe = sheet.subscribe(request);
    return () => {
      cancelAnimationFrame(frame);
      unsubscribe();
    };
  }, [sheet]);

  const handlePointerDown = (event: PointerEvent<HTMLCanvasElement>) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    onStart(toPadPoint(event));
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!onEnter || (event.key !== 'Enter' && event.key !== ' ')) return;
    event.preventDefault();
    onEnter();
  };

  return (
    <canvas
      ref={canvasRef}
      width={PAD_WIDTH}
      height={PAD_HEIGHT}
      role={onEnter ? 'button' : 'img'}
      tabIndex={onEnter ? 0 : undefined}
      onKeyDown={handleKeyDown}
      aria-label={label}
      onPointerDown={handlePointerDown}
      onPointerMove={(event) => event.isPrimary && onMove(toPadPoint(event))}
      onPointerUp={(event) => event.isPrimary && onEnd()}
      onPointerCancel={(event) => event.isPrimary && onEnd()}
      className="outline-focus mx-auto block aspect-[840/682] w-full max-w-[300px] cursor-crosshair touch-none rounded-sm focus-visible:outline-3 md:max-w-[420px]"
    />
  );
}
