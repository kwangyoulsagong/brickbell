import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { SITE_NAME } from '@/shared/config';
import {
  parseSort,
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
  const sort = parseSort((await searchParams).sort);
  return loadCachedServerQuery<ThemeListViewQuery>(themeListViewQuery, { slug, sort }, REVALIDATE_SECONDS);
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
