import type { Metadata } from 'next';
import { CATALOG_PATH } from '@/entities/theme';
import { SITE_NAME } from '@/shared/config';

export function catalogMetadata(themes: readonly { setCount: number }[]): Metadata {
  const setCount = themes.reduce((total, theme) => total + theme.setCount, 0).toLocaleString('ko-KR');
  const hasThemes = themes.length > 0;
  const title = `카탈로그${hasThemes ? ` — 테마 ${themes.length}개` : ''} | ${SITE_NAME}`;
  const description = hasThemes
    ? `테마 ${themes.length}개와 브릭 세트 ${setCount}개를 모았어요. 영화와 캐릭터, 성과 모험, 우주와 로봇처럼 묶음별로 훑어보고 한글이나 영어 이름으로 테마를 찾아보세요. 테마마다 나온 해와 세트 번호, 부품 수를 최신순이나 오래된순으로 볼 수 있어요.`
    : '옛날 세트부터 최근 세트까지 테마별로 모았어요.';

  return {
    title,
    description,
    alternates: { canonical: CATALOG_PATH },
    openGraph: { title, description, url: CATALOG_PATH, siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
    twitter: { card: 'summary', title, description },
  };
}
