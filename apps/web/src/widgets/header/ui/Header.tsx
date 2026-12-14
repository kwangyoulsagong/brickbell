'use client';

import { cn } from 'design-system';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SITE_NAME } from '@/shared/config';
import { Logo } from './Logo';

const CATALOG_PATH = '/themes';
const FOCUS_RING = 'outline-focus rounded-sm focus-visible:outline-3 focus-visible:outline-offset-2';

export function Header() {
  const isCatalog = usePathname().startsWith(CATALOG_PATH);

  return (
    <header className="bg-default border-default border-b">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-[22px] px-4 md:h-16 md:px-6">
        <Link
          href="/"
          aria-label={`${SITE_NAME} 홈`}
          className={cn(
            'font-number text-20 flex h-11 items-center gap-2 font-extrabold tracking-[-0.02em]',
            FOCUS_RING,
          )}
        >
          <Logo />
          {SITE_NAME}
        </Link>
        <nav aria-label="주 메뉴">
          <Link
            href={CATALOG_PATH}
            aria-current={isCatalog ? 'page' : undefined}
            className={cn(
              'flex h-11 items-center px-3 font-bold',
              FOCUS_RING,
              isCatalog ? 'text-primary' : 'text-secondary hover:text-primary',
            )}
          >
            카탈로그
          </Link>
        </nav>
      </div>
    </header>
  );
}
