import type { Metadata } from 'next';
import { connection } from 'next/server';
import { FIGURE_SHAPE, todaysTheme } from '@/entities/figure/server';
import { HomeView } from '@/views/home';

export const metadata: Metadata = { alternates: { canonical: '/' } };

export default async function HomePage() {
  // 주제가 날마다 바뀐다. 빌드한 날의 주제로 굳지 않게 요청마다 정한다
  await connection();
  return <HomeView todaysTheme={todaysTheme(new Date())} figureImage={`/figure/home-${FIGURE_SHAPE}.webp`} />;
}
