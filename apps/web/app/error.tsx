'use client';

import { Button } from 'design-system';
import { useRouter } from 'next/navigation';
import { startTransition } from 'react';

export default function ErrorPage({ reset }: { reset: () => void }) {
  const router = useRouter();

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p>서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요</p>
      <Button variant="secondary" onClick={retry}>
        다시 시도
      </Button>
    </div>
  );
}
