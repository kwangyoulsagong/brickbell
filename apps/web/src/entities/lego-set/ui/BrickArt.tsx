import { cn } from 'design-system';
import type { BrickTone } from '../lib/brickTone';

const STUD_POSITIONS = [76, 105, 134, 163, 192, 221, 250, 279, 308];

/** 세트 사진 자리에 그리는 브릭. 공식 제품 사진은 쓰지 않는다 — legal.md §3 */
export function BrickArt({ tone }: { tone: BrickTone }) {
  return (
    <svg viewBox="0 0 400 300" aria-hidden="true" className={cn('block aspect-4/3 w-full rounded-lg', tone)}>
      {STUD_POSITIONS.map((x) => (
        <rect key={x} x={x} y="130" width="16" height="22" rx="6" fill="currentColor" />
      ))}
      <rect x="64" y="144" width="272" height="108" rx="5" fill="currentColor" />
      <path d="M64 239h272v8a5 5 0 0 1-5 5H69a5 5 0 0 1-5-5z" className="fill-surface-overlay" fillOpacity="0.45" />
    </svg>
  );
}
