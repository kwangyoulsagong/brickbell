'use client';

import { cn } from 'design-system';
import Link from 'next/link';
import { SetCardSkeleton } from '@/entities/lego-set';
import { CATALOG_PATH, formatYears, THEME_SORTS } from '@/entities/theme';
import { useServerQuery, type ServerQuery } from '@/shared/api/relay';
import { useDelayedFlag } from '@/shared/lib';
import { PageTitle, PhotoNotice, SourceNotice } from '@/shared/ui';
import type { ThemeListViewQuery } from '../api/__generated__/ThemeListViewQuery.graphql';
import { themeListViewQuery } from '../api/ThemeListViewQuery';
import { useThemeNavigation } from '../lib/useThemeNavigation';
import { SetGrid } from './SetGrid';
import { SubThemeChips } from './SubThemeChips';
import { ThemeSets } from './ThemeSets';

const SKELETON_DELAY_MILLISECONDS = 300;
const SKELETON_COUNT = 8;

export function ThemeListView({ serverQuery }: { serverQuery: ServerQuery<ThemeListViewQuery> }) {
  const { theme } = useServerQuery(themeListViewQuery, serverQuery);
  const { slug, subTheme = null } = serverQuery.variables;
  const sort = serverQuery.variables.sort === 'OLDEST' ? 'OLDEST' : 'NEWEST';
  const { isPending, selected, linkTo } = useThemeNavigation({ slug, sort, subTheme });
  const isSkeletonShown = useDelayedFlag(isPending, SKELETON_DELAY_MILLISECONDS);

  // 없는 테마는 page.tsx 가 404 로 먼저 답한다
  if (!theme) return null;
  const { firstYear, lastYear } = theme;
  const isEmpty = firstYear == null || lastYear == null;
  const shownSubTheme = theme.subThemes.find(({ code }) => code === subTheme);
  // 하위 테마의 나온 해는 서버가 주지 않는다. 전체의 해를 보여주면 틀린 값이라 개수만 쓴다.
  const countText = shownSubTheme
    ? `${shownSubTheme.setCount.toLocaleString('ko-KR')}개`
    : isEmpty
      ? ''
      : `${formatYears(firstYear, lastYear)} · ${theme.setCount.toLocaleString('ko-KR')}개`;

  return (
    <>
      <Link
        href={CATALOG_PATH}
        className="text-secondary hover:text-primary outline-focus mb-2 inline-flex h-11 items-center rounded-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        ← 카탈로그
      </Link>
      <PageTitle>{theme.name} 세트</PageTitle>
      {isEmpty ? null : <PhotoNotice />}
      {/* 목록이 이어서 늘어나도 출처가 밀려나지 않게 위에 둔다 — legal.md §2 */}
      <SourceNotice className={isEmpty ? 'mt-2' : 'mt-1'} />

      {theme.subThemes.length > 0 ? (
        <SubThemeChips subThemes={theme.subThemes} selected={selected} linkTo={linkTo} />
      ) : null}

      {isEmpty && !isSkeletonShown ? (
        <p className="mt-5">아직 이 테마에 세트가 없어요. 다른 테마를 골라 보세요</p>
      ) : (
        <section aria-label="세트 목록" aria-busy={isPending}>
          <div className="text-14 text-secondary mt-5 flex min-h-11 items-center justify-between gap-3">
            <p>{countText}</p>
            <nav aria-label="정렬" className="-mr-2 flex shrink-0">
              {THEME_SORTS.map(({ value, label }) => {
                const isSelected = value === selected.sort;
                return (
                  <Link
                    key={value}
                    {...linkTo({ ...selected, sort: value })}
                    prefetch={false}
                    aria-current={isSelected ? 'true' : undefined}
                    className={cn(
                      'outline-focus flex h-11 items-center rounded-sm px-2 font-bold focus-visible:outline-3 focus-visible:outline-offset-2',
                      isSelected ? 'text-primary' : 'text-secondary hover:text-primary',
                    )}
                  >
                    {label}
                  </Link>
                );
              })}
            </nav>
          </div>
          {isSkeletonShown ? (
            <SetGrid>
              {Array.from({ length: SKELETON_COUNT }, (_, index) => (
                <li key={index}>
                  <SetCardSkeleton />
                </li>
              ))}
            </SetGrid>
          ) : (
            <ThemeSets
              key={`${sort}-${subTheme}`}
              theme={theme}
              themeSlug={theme.slug}
              totalCount={shownSubTheme?.setCount ?? theme.setCount}
            />
          )}
        </section>
      )}
    </>
  );
}
