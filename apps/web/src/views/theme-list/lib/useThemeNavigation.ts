'use client';

import { useRouter } from 'next/navigation';
import { useOptimistic, useTransition, type MouseEvent } from 'react';
import { themePath, type ThemeAddress } from '@/entities/theme';

/** 누른 칩과 정렬을 응답이 오기 전에 먼저 고른 것으로 보여준다. 실패하면 저절로 돌아간다. */
export function useThemeNavigation(current: ThemeAddress) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [selected, setSelected] = useOptimistic(current);

  const linkTo = (address: ThemeAddress) => ({
    href: themePath(address),
    onClick: (event: MouseEvent) => {
      // 새 탭으로 여는 클릭은 브라우저에 맡긴다
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      startTransition(() => {
        setSelected(address);
        router.push(themePath(address), { scroll: false });
      });
    },
  });

  return { isPending, selected, linkTo };
}
