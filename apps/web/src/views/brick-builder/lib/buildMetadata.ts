import type { Metadata } from 'next';
import { BUILD_PATH, SITE_NAME } from '@/shared/config';

const title = `브릭 쌓기 — 3D 로 만들고 설명서 저장 | ${SITE_NAME}`;
const description =
  '브릭 1,500가지를 3D 로 마음껏 쌓아 보세요. 성과 해적, 도시와 우주처럼 테마 142개에서 실제 세트에 쓰인 부품을 골라 쓸 수 있어요. 다 쌓으면 아래층부터 나눈 조립 설명서와 부품표를 PDF 로 저장해요. 로그인하지 않아도 돼요.';

/** 공유 그림에 브릭 모양을 쓰지 않는다 — legal.md §3 */
export const buildMetadata: Metadata = {
  title,
  description,
  alternates: { canonical: BUILD_PATH },
  openGraph: { title, description, url: BUILD_PATH, siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary', title, description },
};
