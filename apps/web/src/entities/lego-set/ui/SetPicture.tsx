'use client';

import Image from 'next/image';
import { useState } from 'react';
import { pickDrawing } from '../lib/brickScene';
import { pickTone } from '../lib/brickTone';
import { BrickArt } from './BrickArt';

interface SetPictureProps {
  set: { setNumber: string; name: string; imageUrl: string | null | undefined };
  themeSlug: string;
  isFirstRow: boolean;
}

/** 제품 사진. 없거나 받지 못하면 브릭 그림을 그린다. 자르거나 덧그리지 않는다 — legal.md §3 */
export function SetPicture({ set, themeSlug, isFirstRow }: SetPictureProps) {
  const [hasFailed, setHasFailed] = useState(false);
  const { setNumber, name, imageUrl } = set;

  if (!imageUrl || hasFailed) {
    return <BrickArt drawing={pickDrawing({ setNumber, name, themeSlug })} tone={pickTone(setNumber)} />;
  }
  return (
    <div className="bg-surface-photo relative aspect-4/3 w-full overflow-hidden rounded-md">
      <Image
        src={imageUrl}
        alt={`${name} 세트 사진`}
        fill
        sizes="(min-width: 768px) 230px, 45vw"
        loading={isFirstRow ? 'eager' : 'lazy'}
        onError={() => setHasFailed(true)}
        className="object-contain"
      />
    </div>
  );
}
