'use client';

import { chipVariants, cn } from 'design-system';
import Link from 'next/link';
import { brickToneAt, SetCardSkeleton } from '@/entities/lego-set';
import { useServerQuery, type ServerQuery } from '@/shared/api/relay';
import { useDelayedFlag } from '@/shared/lib';
import type { ThemeListViewQuery } from '../api/__generated__/ThemeListViewQuery.graphql';
import { themeListViewQuery } from '../api/ThemeListViewQuery';
import { formatYears } from '../lib/formatYears';
import { THEME_SORTS } from '../lib/themeAddress';
import { useThemeNavigation } from '../lib/useThemeNavigation';
import { PageTitle } from './PageTitle';
import { SetGrid } from './SetGrid';
import { ThemeSets } from './ThemeSets';

const SKELETON_DELAY_MILLISECONDS = 300;
const SKELETON_COUNT = 8;

export function ThemeListView({ serverQuery }: { serverQuery: ServerQuery<ThemeListViewQuery> }) {
  const { themes, theme } = useServerQuery(themeListViewQuery, serverQuery);
  const { slug } = serverQuery.variables;
  const sort = serverQuery.variables.sort === 'OLDEST' ? 'OLDEST' : 'NEWEST';
  const { isPending, selected, linkTo } = useThemeNavigation({ slug, sort });
  const isSkeletonShown = useDelayedFlag(isPending, SKELETON_DELAY_MILLISECONDS);

  // 없는 테마는 page.tsx 가 404 로 먼저 답한다
  if (!theme) return null;
  const { firstYear, lastYear } = theme;
  const isEmpty = firstYear == null || lastYear == null;

  return (
    <>
      <PageTitle>{theme.name} 세트</PageTitle>
      <p className="text-secondary mt-2">옛날 세트부터 최근 세트까지 테마별로 모았어요.</p>

      <nav aria-label="테마" className="mt-6 flex flex-wrap gap-2">
        {themes.map((listed) => {
          const isSelected = listed.slug === selected.slug;
          return (
            <Link
              key={listed.slug}
              {...linkTo({ slug: listed.slug, sort: selected.sort })}
              prefetch={false}
              aria-current={isSelected ? 'page' : undefined}
              className={chipVariants({ isSelected })}
            >
              <span className="truncate">{listed.name}</span>
            </Link>
          );
        })}
      </nav>

      {isEmpty && !isSkeletonShown ? (
        <p className="mt-5">아직 이 테마에 세트가 없어요. 다른 테마를 골라 보세요</p>
      ) : (
        <section aria-label="세트 목록" aria-busy={isPending}>
          <div className="text-14 text-secondary mt-5 flex min-h-11 items-center justify-between gap-3">
            <p>{isEmpty ? '' : `${formatYears(firstYear, lastYear)} · ${theme.setCount.toLocaleString('ko-KR')}개`}</p>
            <nav aria-label="정렬" className="-mr-2 flex shrink-0">
              {THEME_SORTS.map(({ value, label }) => {
                const isSelected = value === selected.sort;
                return (
                  <Link
                    key={value}
                    {...linkTo({ slug: selected.slug, sort: value })}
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
              key={sort}
              theme={theme}
              tone={brickToneAt(themes.findIndex((listed) => listed.slug === theme.slug))}
            />
          )}
        </section>
      )}

      {/* 출처 표시는 CSV 를 쓰는 조건이다 — legal.md §2 */}
      <p className="text-13 text-secondary mt-8">
        세트 데이터 출처:{' '}
        <a
          href="https://rebrickable.com"
          className="text-link outline-focus underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2"
        >
          Rebrickable
        </a>
      </p>
    </>
  );
}
