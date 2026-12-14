import { connection } from 'next/server';
import { todaysTheme } from '@/entities/figure/server';
import { figureMetadata, FigureView } from '@/views/figure';

export const metadata = figureMetadata;

export default async function FigurePage() {
  // 주제가 날마다 바뀐다. 빌드한 날의 주제로 굳지 않게 요청마다 정한다
  await connection();
  return <FigureView todaysTheme={todaysTheme(new Date())} />;
}
