import { SITE_URL } from '@/shared/config';
import { themePath } from '../lib/themeAddress';

/** 검색 결과에 홈 › 캐슬 세트 로 보이게 하는 구조화 데이터 */
export function ThemeBreadcrumb({ name, slug }: { name: string; slug: string }) {
  const breadcrumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: '홈', item: SITE_URL },
      {
        '@type': 'ListItem',
        position: 2,
        name: `${name} 세트`,
        item: `${SITE_URL}${themePath({ slug, sort: 'NEWEST' })}`,
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      // 이름에 < 가 들어가도 script 가 닫히지 않게 바꿔 쓴다
      dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replaceAll('<', '\\u003c') }}
    />
  );
}
