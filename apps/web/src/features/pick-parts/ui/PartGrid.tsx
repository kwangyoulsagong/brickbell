import Image from 'next/image';
import type { FigurePart } from '@/entities/figure';
import { Icon, Tile, Tint } from '@/shared/ui';

interface PartGridProps {
  label: string;
  parts: readonly FigurePart[];
  selectedId: string | null;
  color: string;
  onToggle: (id: string) => void;
  onTakeOff: () => void;
}

const THUMBNAIL_SIZE = 160;
const TINT_ID = 'figure-part-tint';
export function PartGrid({ label, parts, selectedId, color, onToggle, onTakeOff }: PartGridProps) {
  return (
    // 고른 칸의 테두리 3px 이 잘리지 않게 안쪽에 자리를 두고 바깥으로 그만큼 뺀다
    <div
      role="group"
      aria-label={label}
      className="relative -m-1 grid grid-cols-[repeat(auto-fill,minmax(72px,1fr))] content-start gap-2 p-1 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain"
    >
      <Tint id={TINT_ID} color={color} />
      <Tile
        label="없음"
        isSelected={!parts.some(({ id }) => id === selectedId)}
        onClick={onTakeOff}
        className="text-secondary"
      >
        <Icon name="none" />
      </Tile>
      {parts.map(({ id, name, thumbnail }) => (
        <Tile
          key={id}
          lang={thumbnail ? 'en' : undefined}
          label={name}
          isSelected={id === selectedId}
          onClick={() => onToggle(id)}
          // 부품 색은 다크 모드에서도 그대로다. 어두운 색이 묻히지 않게 늘 흰 바탕에 둔다
          className={thumbnail ? 'bg-surface-photo' : ''}
        >
          {thumbnail ? (
            <Image
              src={thumbnail}
              alt=""
              width={THUMBNAIL_SIZE}
              height={THUMBNAIL_SIZE}
              unoptimized
              fetchPriority="low"
              style={{ filter: `url(#${TINT_ID})` }}
            />
          ) : (
            <span className="text-13 font-bold">{name}</span>
          )}
        </Tile>
      ))}
    </div>
  );
}
