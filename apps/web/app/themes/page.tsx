import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { SITE_NAME } from '@/shared/config';
import { CATALOG_PATH, firstThemeQuery, NoThemesView, themePath, type FirstThemeQuery } from '@/views/theme-list';

// 테마 순서는 운영자가 바꾼다. 여는 길목이라 목록(1시간)보다 자주 확인한다.
const REVALIDATE_SECONDS = 60;

export const metadata: Metadata = {
  title: `카탈로그 | ${SITE_NAME}`,
  description: '옛날 세트부터 최근 세트까지 테마별로 모았어요.',
  alternates: { canonical: CATALOG_PATH },
};

export default async function ThemesPage() {
  await connection();
  const { data } = await loadCachedServerQuery<FirstThemeQuery>(firstThemeQuery, {}, REVALIDATE_SECONDS);
  const firstTheme = data.themes[0];
  if (firstTheme) redirect(themePath({ slug: firstTheme.slug, sort: 'NEWEST' }));
  return <NoThemesView />;
}
