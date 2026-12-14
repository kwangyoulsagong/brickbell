import type { Metadata } from 'next';
import { SITE_NAME } from '@/shared/config';
import { formatYears } from './formatYears';
import { themePath } from './themeAddress';

interface ThemeSummary {
  name: string;
  slug: string;
  setCount: number;
  firstYear: number | null | undefined;
  lastYear: number | null | undefined;
}

/** 카탈로그 첫 주소와 테마 주소가 같은 목록을 보여준다. 대표 주소는 언제나 테마 주소다. */
export function themeMetadata({ name, slug, setCount, firstYear, lastYear }: ThemeSummary): Metadata {
  const years = firstYear == null || lastYear == null ? '' : ` ${formatYears(firstYear, lastYear)}`;
  const title = `${name} 세트 목록${years} | ${SITE_NAME}`;
  const description = `${name} 테마의 브릭 세트 ${setCount.toLocaleString('ko-KR')}개를 나온 해 순서로 모았어요. 세트 번호와 이름, 나온 해, 부품 수를 한눈에 볼 수 있어요. 지금은 찾기 어려운 옛날 세트부터 최근에 나온 세트까지 최신순이나 오래된순으로 바꿔 가며 살펴보세요.`;
  const path = themePath({ slug, sort: 'NEWEST' });

  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}
