import Image from 'next/image';
import { thumbnailUrl, type BrickPart } from '@/entities/brick';
import { Tile, Tint } from '@/shared/ui';

interface BrickGridProps {
  parts: readonly BrickPart[];
  picked: string | null;
  /** 작은 그림에 입힐 색 */
  hex: string;
  onPick: (id: string) => void;
}

const THUMBNAIL_SIZE = 160;
const TINT_ID = 'brick-part-tint';
const FIRST_ROWS = 8;

/** 이름은 적지 않고 그림만 보인다. 고르면 장면 아래에 이름이 나온다 */
export function BrickGrid({ parts, picked, hex, onPick }: BrickGridProps) {
  return (
    // 고른 칸의 테두리 3px 이 잘리지 않게 안쪽에 자리를 두고 바깥으로 그만큼 뺀다
    <div
      role="group"
      aria-label="부품"
      className="relative -m-1 grid grid-cols-4 content-start gap-2 p-1 md:min-h-0 md:flex-1 md:overflow-y-auto md:overscroll-contain"
    >
      <Tint id={TINT_ID} color={hex} />
      {parts.map(({ id, name }, index) => (
        <Tile
          key={id}
          lang="en"
          label={name}
          isSelected={id === picked}
          onClick={() => onPick(id)}
          // 부품 색은 다크 모드에서도 그대로다. 어두운 색이 묻히지 않게 늘 흰 바탕에 둔다
          className="bg-surface-photo"
        >
          <Image
            src={thumbnailUrl(id)}
            alt=""
            width={THUMBNAIL_SIZE}
            height={THUMBNAIL_SIZE}
            unoptimized
            // 첫 두 줄은 화면에 바로 보인다. 나머지는 내려서 보일 때 받는다
            loading={index < FIRST_ROWS ? 'eager' : 'lazy'}
            fetchPriority={index < FIRST_ROWS ? 'auto' : 'low'}
            style={{ filter: `url(#${TINT_ID})` }}
          />
        </Tile>
      ))}
    </div>
  );
}
