import type { Overlay, Point } from '../lib/overlay';

interface PictureOverlayProps {
  overlay: Overlay;
  /** 움직임 줄이기를 켰을 때 깜빡이는 대신 굵게 두르는 윤곽 */
  emphasis: readonly Point[][];
  isWide: boolean;
}

const pointsOf = (outline: readonly Point[]) => outline.map(([x, y]) => `${x},${y}`).join(' ');

/**
 * 끼우는 덩어리의 윤곽과 화살표. 그림 바탕이 다크 모드에서도 흰색(`surface-photo`)이고
 * PDF 종이와 같은 그림이라 색을 hex 로 둔다 (web.md §치수)
 */
export function PictureOverlay({ overlay, emphasis, isWide }: PictureOverlayProps) {
  const [lineWidth, head] = isWide ? [6, 24] : [4, 16];
  return (
    <svg aria-hidden className="pointer-events-none absolute inset-0 size-full overflow-visible">
      {overlay.outlines.map((outline, index) => (
        <polygon
          key={`outline-${index}`}
          points={pointsOf(outline)}
          fill="none"
          stroke="#1A1F29"
          strokeWidth={3}
          strokeLinejoin="round"
        />
      ))}
      {overlay.arrows.map(({ from, to }, index) => {
        const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
        const neck: Point = [to[0] - Math.cos(angle) * head, to[1] - Math.sin(angle) * head];
        const side = (turn: number): Point => [
          neck[0] + Math.cos(angle + turn) * head * 0.6,
          neck[1] + Math.sin(angle + turn) * head * 0.6,
        ];
        return (
          <g key={`arrow-${index}`} fill="#1A1F29" stroke="#1A1F29">
            <line x1={from[0]} y1={from[1]} x2={neck[0]} y2={neck[1]} strokeWidth={lineWidth} strokeLinecap="round" />
            <polygon points={pointsOf([to, side(Math.PI / 2), side(-Math.PI / 2)])} strokeWidth={0} />
          </g>
        );
      })}
      {emphasis.map((outline, index) => (
        <polygon
          key={`emphasis-${index}`}
          points={pointsOf(outline)}
          fill="none"
          stroke="#1A1F29"
          strokeWidth={4}
          strokeLinejoin="round"
        />
      ))}
    </svg>
  );
}
