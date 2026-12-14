import type { Metadata } from 'next';
import { connection } from 'next/server';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { SITE_NAME } from '@/shared/config';
import {
  CATALOG_PATH,
  firstThemeQuery,
  NoThemesView,
  ThemeBreadcrumb,
  ThemeListView,
  themeListViewQuery,
  themeMetadata,
  type FirstThemeQuery,
  type ThemeListViewQuery,
} from '@/views/theme-list';

// 테마 순서는 운영자가 바꾼다. 여는 길목이라 목록보다 자주 확인한다.
const FIRST_THEME_REVALIDATE_SECONDS = 60;
const LIST_REVALIDATE_SECONDS = 3600;

/** 첫 번째 공개 테마를 이 주소에서 바로 보여준다. 테마 주소로 넘기면 그사이 화면이 비어 깜빡인다. */
async function loadFirstTheme() {
  await connection();
  const { data } = await loadCachedServerQuery<FirstThemeQuery>(firstThemeQuery, {}, FIRST_THEME_REVALIDATE_SECONDS);
  const slug = data.themes[0]?.slug;
  if (!slug) return null;
  return loadCachedServerQuery<ThemeListViewQuery>(
    themeListViewQuery,
    { slug, sort: 'NEWEST' },
    LIST_REVALIDATE_SECONDS,
  );
}

export async function generateMetadata(): Promise<Metadata> {
  const theme = (await loadFirstTheme())?.data.theme;
  if (theme) return themeMetadata(theme);
  return {
    title: `카탈로그 | ${SITE_NAME}`,
    description: '옛날 세트부터 최근 세트까지 테마별로 모았어요.',
    alternates: { canonical: CATALOG_PATH },
  };
}

export default async function ThemesPage() {
  const serverQuery = await loadFirstTheme();
  const theme = serverQuery?.data.theme;
  if (!serverQuery || !theme) return <NoThemesView />;

  return (
    <>
      <ThemeBreadcrumb name={theme.name} slug={theme.slug} />
      <ThemeListView serverQuery={serverQuery} />
    </>
  );
}
