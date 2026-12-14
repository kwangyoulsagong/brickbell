import type { Metadata } from 'next';
import { FIGURE_PATH, SITE_NAME } from '@/shared/config';

const title = `내 피겨 만들기 | ${SITE_NAME}`;
const description =
  '상체에 그림을 그리면 3D 피겨에 바로 입혀져요. 머리카락과 모자, 망토, 손에 드는 것을 골라 나만의 피겨를 만들고 카드로 저장해 보세요. 매일 새로운 주제가 나오고 로그인하지 않아도 돼요.';

/** 공유 그림에는 피겨 모양을 쓰지 않는다 — legal.md §1 */
export const figureMetadata: Metadata = {
  title,
  description,
  alternates: { canonical: FIGURE_PATH },
  openGraph: { title, description, url: FIGURE_PATH, siteName: SITE_NAME, locale: 'ko_KR', type: 'website' },
  twitter: { card: 'summary', title, description },
};
