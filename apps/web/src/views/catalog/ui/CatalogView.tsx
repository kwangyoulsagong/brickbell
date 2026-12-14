'use client';

import { chipVariants } from 'design-system';
import { useState } from 'react';
import { ThemeTile } from '@/entities/theme';
import { useServerQuery, type ServerQuery } from '@/shared/api/relay';
import { PageTitle, SourceNotice } from '@/shared/ui';
import type { CatalogViewQuery } from '../api/__generated__/CatalogViewQuery.graphql';
import { catalogViewQuery } from '../api/CatalogViewQuery';
import { findThemes } from '../lib/findThemes';
import { THEME_GROUPS } from '../lib/themeGroups';

export function CatalogView({ serverQuery }: { serverQuery: ServerQuery<CatalogViewQuery> }) {
  const { themes } = useServerQuery(catalogViewQuery, serverQuery);
  const [keyword, setKeyword] = useState('');
  const wanted = keyword.trim();
  const found = findThemes(themes, wanted);
  const setCount = themes.reduce((total, theme) => total + theme.setCount, 0);
  const groups = THEME_GROUPS.map((group) => ({
    ...group,
    id: group.value.toLowerCase(),
    themes: found.filter((theme) => theme.group === group.value),
  })).filter((group) => group.themes.length > 0);

  return (
    <>
      <PageTitle>카탈로그</PageTitle>
      <p className="text-secondary mt-2">
        테마 {themes.length}개, 세트 {setCount.toLocaleString('ko-KR')}개를 모았어요.
      </p>

      <input
        type="search"
        aria-label="테마 이름으로 찾기"
        placeholder="테마 이름으로 찾기 (예: Star Wars, ring)"
        autoComplete="off"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setKeyword('');
        }}
        className="bg-surface-card placeholder:text-tertiary outline-focus mt-6 block h-12 w-full rounded-md px-4 focus-visible:outline-3 focus-visible:outline-offset-2 md:w-[480px]"
      />
      <p role="status" className="sr-only">
        {wanted && found.length > 0 ? `테마 ${found.length}개를 찾았어요` : ''}
      </p>

      {groups.length > 0 ? (
        <nav aria-label="묶음" className="mt-4 flex flex-wrap gap-2">
          {groups.map((group) => (
            <a key={group.id} href={`#${group.id}`} className={chipVariants()}>
              {group.label}
            </a>
          ))}
        </nav>
      ) : (
        <p role="status" className="mt-5 wrap-anywhere">
          {`'${wanted}'와 맞는 테마가 없어요. 영어 이름으로 찾아 보세요`}
        </p>
      )}

      {groups.map((group) => (
        <section key={group.id} id={group.id} aria-labelledby={`${group.id}-title`} className="mt-10 scroll-mt-4">
          <h2 id={`${group.id}-title`} className="text-20 leading-7 font-extrabold">
            {group.label}
          </h2>
          <ul className="mt-4 grid gap-2 md:grid-cols-4 md:gap-3">
            {group.themes.map((theme) => (
              <li key={theme.slug} className="min-w-0">
                <ThemeTile theme={theme} />
              </li>
            ))}
          </ul>
        </section>
      ))}

      <SourceNotice />
    </>
  );
}
