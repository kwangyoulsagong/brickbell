import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { loadCachedServerQuery } from '@/shared/api/relay/server';
import { SITE_NAME, SITE_URL } from '@/shared/config';
import {
  formatYears,
  parseSort,
  themeListViewQuery,
  ThemeListView,
  themePath,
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
  if (!theme) return { title: `찾는 테마가 없어요 | ${SITE_NAME}` };

  const years =
    theme.firstYear == null || theme.lastYear == null ? '' : ` ${formatYears(theme.firstYear, theme.lastYear)}`;
  const title = `${theme.name} 세트 목록${years} | ${SITE_NAME}`;
  const description = `${theme.name} 테마의 브릭 세트 ${theme.setCount.toLocaleString('ko-KR')}개를 나온 해 순서로 모았어요. 세트 번호와 이름, 나온 해, 부품 수를 한눈에 볼 수 있어요. 지금은 찾기 어려운 옛날 세트부터 최근에 나온 세트까지 최신순이나 오래된순으로 바꿔 가며 살펴보세요.`;
  const path = themePath({ slug: theme.slug, sort: 'NEWEST' });
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}

export default async function ThemePage(props: ThemePageProps) {
  const serverQuery = await loadTheme(props);
  const { theme } = serverQuery.data;
  if (!theme) notFound();

  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: `${theme.name} 세트`,
        item: `${SITE_URL}${themePath({ slug: theme.slug, sort: 'NEWEST' })}`,
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // 이름에 < 가 들어가도 script 가 닫히지 않게 바꿔 쓴다
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replaceAll('<', '\\u003c') }}
      />
      <ThemeListView serverQuery={serverQuery} />
    </>
  );
}
