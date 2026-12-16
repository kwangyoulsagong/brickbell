'use client';

import { Button } from 'design-system';
import { useEffect, useEffectEvent, useState, useTransition } from 'react';
import { usePaginationFragment } from 'react-relay';
import { graphql } from 'relay-runtime';
import { SetCard, SetCardSkeleton } from '@/entities/lego-set';
import { hasErrorCode } from '@/shared/api/relay';
import { useStartAtTop } from '../lib/useStartAtTop';
import { useVisibleRows } from '../lib/useVisibleRows';
import type { ThemeSets_theme$key } from './__generated__/ThemeSets_theme.graphql';
import type { ThemeSetsPaginationQuery } from './__generated__/ThemeSetsPaginationQuery.graphql';
import { SetGrid } from './SetGrid';

const PAGE_SIZE = 24;
const FIRST_ROW_COUNT = 4;
const SKELETON_KEYS = ['first', 'second', 'third', 'fourth'] as const;

interface ThemeSetsProps {
  theme: ThemeSets_theme$key;
  themeSlug: string;
  /** 고른 테마나 하위 테마의 전체 세트 수. 카드가 몇 번째인지 읽어 줄 때 쓴다 */
  totalCount: number;
}

export function ThemeSets({ theme, themeSlug, totalCount }: ThemeSetsProps) {
  const { data, hasNext, isLoadingNext, loadNext, refetch } = usePaginationFragment<
    ThemeSetsPaginationQuery,
    ThemeSets_theme$key
  >(
    graphql`
      fragment ThemeSets_theme on Theme
      @argumentDefinitions(
        count: { type: "Int", defaultValue: 24 }
        cursor: { type: "String" }
        sort: { type: "ThemeSetSort", defaultValue: NEWEST }
        subTheme: { type: "Int" }
      )
      @refetchable(queryName: "ThemeSetsPaginationQuery") {
        sets(first: $count, after: $cursor, sort: $sort, subTheme: $subTheme) @connection(key: "ThemeSets_sets") {
          edges {
            node {
              id
              ...SetCard_set
            }
          }
        }
      }
    `,
    theme,
  );
  const edges = data.sets.edges;
  // 목록 끝을 재기 전에 맨 위로 가야 되돌린 자리에서 다음 쪽을 부르지 않는다
  useStartAtTop();
  const { listRef, columnCount, rowWindow, isNearEnd } = useVisibleRows(edges.length);
  const [hasFailed, setHasFailed] = useState(false);
  // 이어 읽을 위치를 서버가 못 읽었다. 다시 불러오면 처음부터 받는다
  const [mustRestart, setMustRestart] = useState(false);
  const [hasLoadedMore, setHasLoadedMore] = useState(false);
  const [isRestarting, startRestart] = useTransition();

  const loadMore = useEffectEvent(() => {
    loadNext(PAGE_SIZE, {
      onComplete: (error) => {
        setHasFailed(error !== null);
        setMustRestart(error !== null && hasErrorCode(error, 'INVALID_CURSOR'));
        if (!error) setHasLoadedMore(true);
      },
    });
  });

  // 실패한 뒤에는 버튼을 누를 때까지 다시 부르지 않는다. 스크롤마다 같은 실패를 되풀이하지 않는다
  const canLoadMore = isNearEnd && hasNext && !isLoadingNext && !hasFailed && !isRestarting;
  useEffect(() => {
    if (canLoadMore) loadMore();
  }, [canLoadMore]);

  const retry = () => {
    if (!mustRestart) {
      setHasFailed(false);
      return;
    }
    startRestart(() => {
      refetch(
        {},
        {
          fetchPolicy: 'network-only',
          onComplete: (error) => {
            if (error) return;
            setHasFailed(false);
            setMustRestart(false);
            window.scrollTo({ top: 0 });
          },
        },
      );
    });
  };

  const firstIndex = rowWindow ? rowWindow.firstRow * columnCount : 0;
  const shownEdges = rowWindow ? edges.slice(firstIndex, rowWindow.endRow * columnCount) : edges;

  return (
    <>
      <SetGrid
        ref={listRef}
        style={rowWindow ? { paddingTop: rowWindow.paddingTop, paddingBottom: rowWindow.paddingBottom } : undefined}
      >
        {shownEdges.map(({ node }, shownIndex) => {
          const index = firstIndex + shownIndex;
          return (
            <li key={node.id} aria-setsize={totalCount} aria-posinset={index + 1}>
              <SetCard set={node} themeSlug={themeSlug} isFirstRow={index < FIRST_ROW_COUNT} />
            </li>
          );
        })}
      </SetGrid>
      <p role="status" className="sr-only">
        {hasLoadedMore ? `세트를 더 불러왔어요. 지금 ${edges.length}개가 보여요` : ''}
      </p>
      {hasNext && !hasFailed ? (
        // 받기 전부터 한 줄 자리를 차지한다. 다음 쪽이 들어와도 푸터가 들썩이지 않는다
        <SetGrid aria-hidden="true" className="mt-3 md:mt-4">
          {SKELETON_KEYS.map((key, index) => (
            <li key={key} className={index >= 2 ? 'hidden md:block' : undefined}>
              <SetCardSkeleton />
            </li>
          ))}
        </SetGrid>
      ) : null}
      {hasNext && hasFailed ? (
        <div className="mt-8 flex flex-col items-center gap-3">
          <p role="alert" className="text-14 text-feedback-error">
            더 불러오지 못했어요
          </p>
          <Button variant="secondary" isLoading={isRestarting} onClick={retry} className="w-full md:w-auto md:min-w-40">
            다시 불러오기
          </Button>
        </div>
      ) : null}
    </>
  );
}
