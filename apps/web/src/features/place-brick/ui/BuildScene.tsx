'use client';

import { cn } from 'design-system';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type WheelEvent } from 'react';
import { createBuildStage, type Box, type BuildStage } from '@/entities/brick';
import type { CursorStep } from '../model/keyboardCursor';
import type { Workbench } from '../model/workbench';

interface BuildSceneProps {
  workbench: Workbench;
  onReady: (stage: BuildStage | null) => void;
  /** 처음 열 때와 장면을 바꿀 때 이만큼이 다 보이게 물러난다 */
  bounds: Box | null;
  /** 이 값이 바뀌면 다시 물러난다. 지금 장면의 번호다 */
  fitKey: number;
}

/** 손가락은 가만히 눌러도 조금 움직인다 */
const TAP_RANGE = 6;
/** 들고 있는 브릭이 손가락에 가려지지 않게 이만큼 위에 띄운다 */
const FINGER_LIFT = 56;
const WHEEL_ZOOM = 0.0015;
const KEY_ZOOM = 1.2;
const KEY_ORBIT = 24;

interface Press {
  x: number;
  y: number;
  button: number;
  hasMoved: boolean;
}

const ARROWS: Record<string, CursorStep> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'forward',
  ArrowDown: 'back',
  PageUp: 'up',
  PageDown: 'down',
};

const ORBIT_KEYS: Record<string, readonly [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

export function BuildScene({ workbench, onReady, bounds, fitKey }: BuildSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<BuildStage | null>(null);
  const pressesRef = useRef(new Map<number, Press>());
  const pinchRef = useRef<{ distance: number; x: number; y: number } | null>(null);
  const fittedKeyRef = useRef<number | null>(null);
  /** 두 손가락을 댄 동작은 손가락을 모두 뗄 때까지 놓기가 아니다 */
  const wasPinchingRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const created = createBuildStage(containerRef.current);
    setStage(created);
    onReady(created.canDraw ? created : null);
    workbench.connect(created);
    return () => {
      workbench.connect(null);
      created.dispose();
    };
  }, [workbench, onReady]);

  useEffect(() => {
    if (!stage || !bounds || fittedKeyRef.current === fitKey) return;
    fittedKeyRef.current = fitKey;
    stage.fit(bounds);
  }, [stage, bounds, fitKey]);

  const presses = pressesRef.current;
  const isHolding = () => workbench.getState().held !== null;
  const aimFinger = (x: number, y: number) => {
    if (!stage) return;
    const lifted = y - FINGER_LIFT;
    workbench.point(stage.isInside(x, lifted) ? stage.rayAt(x, lifted) : null);
  };

  const twoFingers = () => {
    const [first, second] = [...presses.values()];
    if (!first || !second) return null;
    return {
      distance: Math.hypot(first.x - second.x, first.y - second.y),
      x: (first.x + second.x) / 2,
      y: (first.y + second.y) / 2,
    };
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    presses.set(event.pointerId, { x: event.clientX, y: event.clientY, button: event.button, hasMoved: false });
    pinchRef.current = twoFingers();
    if (presses.size > 1) {
      wasPinchingRef.current = true;
      workbench.point(null);
    }
    if (event.pointerType === 'touch' && presses.size === 1 && isHolding()) aimFinger(event.clientX, event.clientY);
  };

  const handlePointerMove = (event: PointerEvent) => {
    if (!stage) return;
    const press = presses.get(event.pointerId);
    if (!press) {
      if (event.pointerType === 'mouse') workbench.point(stage.rayAt(event.clientX, event.clientY));
      return;
    }
    const [dx, dy] = [event.clientX - press.x, event.clientY - press.y];
    const moved = press.hasMoved || Math.hypot(dx, dy) > TAP_RANGE;
    if (!moved) return;
    presses.set(event.pointerId, { ...press, x: event.clientX, y: event.clientY, hasMoved: true });

    const pinch = pinchRef.current;
    const now = twoFingers();
    if (pinch && now) {
      // 두 손가락: 벌리면 크게 본다. 브릭을 들고 있으면 돌리고, 아니면 옆으로 옮긴다
      stage.zoom(now.distance / Math.max(1, pinch.distance));
      if (isHolding()) stage.orbit((now.x - pinch.x) * 2, (now.y - pinch.y) * 2);
      else stage.pan(now.x - pinch.x, now.y - pinch.y);
      pinchRef.current = now;
      return;
    }
    if (wasPinchingRef.current) return;
    if (event.pointerType === 'touch' && isHolding()) {
      aimFinger(event.clientX, event.clientY);
      return;
    }
    if (press.button === 2) stage.pan(event.clientX - press.x, event.clientY - press.y);
    else stage.orbit(event.clientX - press.x, event.clientY - press.y);
  };

  const handlePointerUp = (event: PointerEvent) => {
    const press = presses.get(event.pointerId);
    presses.delete(event.pointerId);
    const wasPinching = wasPinchingRef.current;
    pinchRef.current = twoFingers();
    if (presses.size === 0) wasPinchingRef.current = false;
    if (!stage || !press || wasPinching || press.button === 2) return;
    if (event.pointerType === 'touch' && isHolding()) {
      // 장면 밖에서 떼면 놓지 않는다
      const lifted = event.clientY - FINGER_LIFT;
      if (stage.isInside(event.clientX, lifted)) workbench.place();
      workbench.point(null);
      return;
    }
    if (!press.hasMoved) workbench.tap(stage.rayAt(event.clientX, event.clientY));
  };

  const handlePointerCancel = (event: PointerEvent) => {
    presses.delete(event.pointerId);
    pinchRef.current = null;
    if (presses.size === 0) wasPinchingRef.current = false;
    if (event.pointerType === 'touch') workbench.point(null);
  };

  const handleWheel = (event: WheelEvent) => stage?.zoom(Math.exp(-event.deltaY * WHEEL_ZOOM));

  const handleKeyDown = (event: KeyboardEvent) => {
    if (!stage) return;
    const step = ARROWS[event.key];
    const orbit = ORBIT_KEYS[event.key];
    if (event.shiftKey && orbit) stage.orbit(orbit[0] * KEY_ORBIT, orbit[1] * KEY_ORBIT);
    else if (step) workbench.moveCursor(step, stage.getAngle().yaw);
    else if (event.key === 'Enter') workbench.place();
    else if (event.key === 'r' || event.key === 'R') workbench.spinHand();
    else if (event.key === 'Escape') workbench.dropHand();
    else if (event.key === '+' || event.key === '=') stage.zoom(KEY_ZOOM);
    else if (event.key === '-') stage.zoom(1 / KEY_ZOOM);
    else return;
    event.preventDefault();
  };

  return (
    <div
      ref={containerRef}
      role="application"
      aria-roledescription="브릭 쌓기 장면"
      aria-label="쌓은 모습. 화살표로 자리를 옮기고 PageUp, PageDown 으로 층을 바꾸고 Enter 로 놓아요. Shift 와 화살표로 돌려 봐요"
      tabIndex={0}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onPointerLeave={(event) => {
        if (event.pointerType === 'mouse' && presses.size === 0) workbench.point(null);
      }}
      onWheel={handleWheel}
      onKeyDown={handleKeyDown}
      onContextMenu={(event) => event.preventDefault()}
      className={cn(
        'outline-focus size-full touch-none rounded-lg -outline-offset-3 select-none focus-visible:outline-3',
        'cursor-crosshair',
      )}
    />
  );
}
