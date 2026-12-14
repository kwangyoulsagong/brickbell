'use client';

import { chipVariants, cn } from 'design-system';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import type { ThemeAddress } from '@/entities/theme';
import type { useThemeNavigation } from '../lib/useThemeNavigation';

const FIRST_CHIP_COUNT = 8;

interface SubThemeChipsProps {
  subThemes: readonly { code: number; name: string }[];
  selected: ThemeAddress;
  linkTo: ReturnType<typeof useThemeNavigation>['linkTo'];
}

export function SubThemeChips({ subThemes, selected, linkTo }: SubThemeChipsProps) {
  const [hasOpened, setHasOpened] = useState(false);
  const firstHiddenChip = useRef<HTMLAnchorElement>(null);

  // 주소로 바로 들어온 하위 테마가 뒤쪽에 있으면 고른 칩이 보이게 편다
  const selectedIndex = subThemes.findIndex(({ code }) => code === selected.subTheme);
  const isOpen = hasOpened || selectedIndex >= FIRST_CHIP_COUNT;
  const shown = isOpen ? subThemes : subThemes.slice(0, FIRST_CHIP_COUNT);
  const hiddenCount = subThemes.length - shown.length;

  const open = () => {
    // 누른 버튼이 사라진다. 키보드 자리를 새로 나온 첫 칩으로 옮긴다.
    flushSync(() => setHasOpened(true));
    firstHiddenChip.current?.focus();
  };

  return (
    <nav aria-label="하위 테마" className="mt-6 flex flex-wrap gap-2">
      {[{ code: null, name: '전체' }, ...shown].map(({ code, name }, index) => {
        const isSelected = code === selected.subTheme;
        return (
          <Link
            key={code ?? 'all'}
            ref={index === FIRST_CHIP_COUNT + 1 ? firstHiddenChip : undefined}
            {...linkTo({ ...selected, subTheme: code })}
            prefetch={false}
            aria-current={isSelected ? 'page' : undefined}
            className={chipVariants({ isSelected })}
          >
            <span className="truncate">{name}</span>
          </Link>
        );
      })}
      {hiddenCount > 0 ? (
        <button type="button" aria-expanded={false} onClick={open} className={cn(chipVariants(), 'cursor-pointer')}>
          더 보기 ({hiddenCount})
        </button>
      ) : null}
    </nav>
  );
}
