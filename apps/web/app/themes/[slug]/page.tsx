import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { parseSort, parseSubTheme } from '@/entities/theme';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { SITE_NAME } from '@/shared/config';
import {
  ThemeBreadcrumb,
  ThemeListView,
  themeListViewQuery,
  themeMetadata,
  type ThemeListViewQuery,
} from '@/views/theme-list';

const REVALIDATE_SECONDS = 3600;

type ThemePageProps = PageProps<'/themes/[slug]'>;

async function loadTheme({ params, searchParams }: ThemePageProps) {
  const { slug } = await params;
  const { sort: sortParam, sub } = await searchParams;
  const sort = parseSort(sortParam);
  const subTheme = parseSubTheme(sub);
  const load = (code: number | null) =>
    loadCachedServerQuery<ThemeListViewQuery>(themeListViewQuery, { slug, sort, subTheme: code }, REVALIDATE_SECONDS);

  const serverQuery = await load(subTheme);
  const { theme } = serverQuery.data;
  const isUnknownSubTheme = subTheme !== null && theme && !theme.subThemes.some(({ code }) => code === subTheme);
  return isUnknownSubTheme ? load(null) : serverQuery;
}

export async function generateMetadata(props: ThemePageProps): Promise<Metadata> {
  const { theme } = (await loadTheme(props)).data;
  return theme ? themeMetadata(theme) : { title: `찾는 테마가 없어요 | ${SITE_NAME}` };
}

export default async function ThemePage(props: ThemePageProps) {
  const serverQuery = await loadTheme(props);
  const { theme } = serverQuery.data;
  if (!theme) notFound();

  return (
    <>
      <ThemeBreadcrumb name={theme.name} slug={theme.slug} />
      <ThemeListView serverQuery={serverQuery} />
    </>
  );
}
