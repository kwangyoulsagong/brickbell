import { cn } from 'design-system';
import type { BrickTone } from '../lib/brickTone';
import { rowsOf, type DrawingName } from '../lib/sceneDrawings';

interface BrickArtProps {
  drawing: DrawingName;
  tone: BrickTone;
}

/** 사진이 없는 세트의 자리에 브릭으로 그린 장면 */
export function BrickArt({ drawing, tone }: BrickArtProps) {
  return (
    <svg
      viewBox="0 0 400 300"
      aria-hidden="true"
      className={cn('block aspect-4/3 w-full rounded-md fill-none stroke-current', tone.base)}
    >
      {rowsOf(drawing).map(({ main, accent, ground, studs, stars }, index) => (
        <g key={index}>
          <g strokeWidth="24" strokeLinecap="square">
            {main ? <path d={main} /> : null}
            {accent ? <path d={accent} className={tone.accent} /> : null}
            {ground ? <path d={ground} strokeOpacity="0.3" /> : null}
          </g>
          {studs ? (
            <path d={studs} className="stroke-brick-stud" strokeOpacity="0.18" strokeWidth="13" strokeLinecap="round" />
          ) : null}
          {stars ? <path d={stars} strokeWidth="6" strokeLinecap="round" /> : null}
        </g>
      ))}
    </svg>
  );
}
