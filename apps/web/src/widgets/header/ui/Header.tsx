'use client';

import { cn } from 'design-system';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BUILD_PATH, FIGURE_PATH, SITE_NAME } from '@/shared/config';
import { Logo } from './Logo';

/** 피겨 만들기, 브릭 쌓기, 세트 카탈로그는 서로 다른 메뉴다 */
const MENUS = [
  { label: '내 피겨', path: FIGURE_PATH },
  { label: '브릭 쌓기', path: BUILD_PATH },
  { label: '카탈로그', path: '/themes' },
] as const;
const FOCUS_RING = 'outline-focus rounded-sm focus-visible:outline-3 focus-visible:outline-offset-2';

export function Header() {
  const pathname = usePathname();

  return (
    <header className="bg-default border-default border-b">
      <div className="mx-auto flex h-14 max-w-[1080px] items-center gap-2 px-4 md:h-16 md:gap-[22px] md:px-6">
        <Link
          href="/"
          aria-label={`${SITE_NAME} 홈`}
          className={cn(
            'font-number text-20 flex h-11 min-w-11 items-center justify-center gap-2 font-extrabold tracking-[-0.02em]',
            FOCUS_RING,
          )}
        >
          <Logo />
          {/* 메뉴가 셋이라 좁은 화면에서는 로고만 둔다 */}
          <span className="hidden md:inline">{SITE_NAME}</span>
        </Link>
        <nav aria-label="주 메뉴" className="flex">
          {MENUS.map(({ label, path }) => {
            const isCurrent = pathname === path || pathname.startsWith(`${path}/`);
            return (
              <Link
                key={path}
                href={path}
                aria-current={isCurrent ? 'page' : undefined}
                className={cn(
                  'flex h-11 items-center px-2.5 font-bold whitespace-nowrap md:px-3',
                  FOCUS_RING,
                  isCurrent ? 'text-primary' : 'text-secondary hover:text-primary',
                )}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
