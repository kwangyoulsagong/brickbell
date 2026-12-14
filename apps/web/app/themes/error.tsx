'use client';

import { LoadError } from '@/shared/ui';

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <LoadError message="세트를 불러오지 못했어요. 잠시 후 다시 시도해 주세요" reset={reset} />;
}
