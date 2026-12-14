'use client';

import { Button } from 'design-system';
import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useEffect, useState } from 'react';

interface LoadErrorProps {
  message: string;
  reset: () => void;
}

/** error.tsx 들이 같이 쓴다. 서버에서 다시 받아 온 다음 화면을 되살린다. */
export function LoadError({ message, reset }: LoadErrorProps) {
  const router = useRouter();
  const search = useSearchParams().toString();
  const [failedSearch] = useState(search);

  // Next 는 경로가 바뀔 때만 에러를 지운다. 정렬처럼 물음표 뒤만 바뀌면 여기서 지운다.
  useEffect(() => {
    if (search !== failedSearch) reset();
  }, [search, failedSearch, reset]);

  const retry = () =>
    startTransition(() => {
      router.refresh();
      reset();
    });

  return (
    <div role="alert" className="flex flex-col items-start gap-4">
      <p>{message}</p>
      <Button variant="secondary" onClick={retry}>
        다시 시도
      </Button>
    </div>
  );
}
