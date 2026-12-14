'use client';

import { Button } from 'design-system';
import { useState } from 'react';
import { usePaginationFragment } from 'react-relay';
import { graphql } from 'relay-runtime';
import { SetCard } from '@/entities/lego-set';
import type { ThemeSets_theme$key } from './__generated__/ThemeSets_theme.graphql';
import type { ThemeSetsPaginationQuery } from './__generated__/ThemeSetsPaginationQuery.graphql';
import { SetGrid } from './SetGrid';

const PAGE_SIZE = 24;
const FIRST_ROW_COUNT = 4;

interface ThemeSetsProps {
  theme: ThemeSets_theme$key;
  themeSlug: string;
}

export function ThemeSets({ theme, themeSlug }: ThemeSetsProps) {
  const { data, hasNext, isLoadingNext, loadNext } = usePaginationFragment<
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
  const [hasFailed, setHasFailed] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const shownCount = data.sets.edges.length;

  const loadMore = () => {
    setHasFailed(false);
    setAnnouncement('');
    loadNext(PAGE_SIZE, {
      onComplete: (error) => {
        setHasFailed(error !== null);
        if (!error) setAnnouncement('세트를 더 불러왔어요');
      },
    });
  };

  return (
    <>
      <SetGrid>
        {data.sets.edges.map(({ node }, index) => (
          <li key={node.id}>
            <SetCard set={node} themeSlug={themeSlug} isFirstRow={index < FIRST_ROW_COUNT} />
          </li>
        ))}
      </SetGrid>
      <p role="status" className="sr-only">
        {announcement ? `${announcement}. 지금 ${shownCount}개가 보여요` : ''}
      </p>
      {hasNext ? (
        <div className="mt-8 flex flex-col items-center gap-3">
          {hasFailed ? (
            <p role="alert" className="text-14 text-feedback-error">
              더 불러오지 못했어요. 다시 눌러 주세요
            </p>
          ) : null}
          <Button
            variant="secondary"
            isLoading={isLoadingNext}
            onClick={loadMore}
            className="w-full md:w-auto md:min-w-40"
          >
            더 보기
          </Button>
        </div>
      ) : null}
    </>
  );
}
