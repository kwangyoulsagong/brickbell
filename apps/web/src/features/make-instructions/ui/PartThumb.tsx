import Image from 'next/image';
import { findColor, thumbnailUrl } from '@/entities/brick';
import { Tint } from '@/shared/ui';

const THUMBNAIL_SIZE = 160;
export const tintIdOf = (color: string) => `instruction-tint-${color}`;

/** 쓰인 색마다 한 번씩만 둔다 */
export function Tints({ colors }: { colors: readonly string[] }) {
  return [...new Set(colors)].map((color) => (
    <Tint key={color} id={tintIdOf(color)} color={findColor(color)?.hex ?? '#ffffff'} />
  ));
}

export function PartThumb({ part, color, size }: { part: string; color: string; size: number }) {
  return (
    <span
      className="bg-surface-photo grid shrink-0 place-items-center rounded-md"
      style={{ width: size, height: size }}
    >
      <Image
        src={thumbnailUrl(part)}
        alt=""
        width={THUMBNAIL_SIZE}
        height={THUMBNAIL_SIZE}
        unoptimized
        className="size-full"
        style={{ filter: `url(#${tintIdOf(color)})` }}
      />
    </span>
  );
}
