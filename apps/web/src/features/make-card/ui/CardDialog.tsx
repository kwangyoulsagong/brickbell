'use client';

import { Button, buttonVariants } from 'design-system';
import { useEffect, useMemo, useRef, useState } from 'react';

interface CardDialogProps {
  card: Blob;
  theme: string;
  onClose: () => void;
}

const CARD_SIZE = { width: 1080, height: 1500 } as const;

export function CardDialog({ card, theme, onClose }: CardDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const linkRef = useRef<HTMLAnchorElement>(null);
  const file = useMemo(() => new File([card], `내 피겨 - ${theme}.png`, { type: card.type }), [card, theme]);
  const [hasShareFailed, setHasShareFailed] = useState(false);
  const canShare = typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] });

  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (imageRef.current) imageRef.current.src = url;
    if (linkRef.current) linkRef.current.href = url;
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const share = () => {
    setHasShareFailed(false);
    navigator.share({ files: [file], title: theme }).catch((error: unknown) => {
      // 공유 창을 그냥 닫은 것은 실패가 아니다
      if (!(error instanceof DOMException && error.name === 'AbortError')) setHasShareFailed(true);
    });
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-label="완성한 카드"
      className="bg-default text-primary backdrop:bg-surface-overlay m-auto max-h-[calc(100dvh-32px)] w-[min(440px,calc(100vw-32px))] rounded-xl p-4"
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 브라우저가 방금 만든 사진이라 next/image 가 다룰 수 없다 */}
      <img
        ref={imageRef}
        alt={`${theme} 카드`}
        {...CARD_SIZE}
        className="border-default h-auto w-full rounded-lg border"
      />
      <div className="bg-default sticky bottom-0 flex flex-wrap gap-2 pt-4">
        <p role="status" className={hasShareFailed ? 'text-14 w-full' : 'sr-only'}>
          {hasShareFailed ? '공유하지 못했어요. 사진으로 저장해 주세요' : ''}
        </p>
        <a ref={linkRef} download={file.name} className={buttonVariants({ className: 'flex-1' })}>
          사진 저장
        </a>
        {canShare ? (
          <Button variant="secondary" className="flex-1" onClick={share}>
            공유
          </Button>
        ) : null}
        <Button variant="ghost" onClick={() => dialogRef.current?.close()}>
          닫기
        </Button>
      </div>
    </dialog>
  );
}
