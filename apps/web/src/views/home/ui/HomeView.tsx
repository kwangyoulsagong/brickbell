'use client';

import { buttonVariants } from 'design-system';
import Link from 'next/link';
import { useServerQuery, type ServerQuery } from '@/shared/api/relay';
import type { HomeViewQuery } from '../api/__generated__/HomeViewQuery.graphql';
import { homeViewQuery } from '../api/HomeViewQuery';

export function HomeView({ serverQuery }: { serverQuery: ServerQuery<HomeViewQuery> }) {
  const { health } = useServerQuery(homeViewQuery, serverQuery);

  return (
    <>
      <h1 className="text-28 md:text-38 font-extrabold tracking-[-0.025em]">BrickBell</h1>
      <p className="text-secondary mt-2">{health === 'ok' ? '서버와 연결됐어요' : '서버가 준비 중이에요'}</p>
      <Link href="/themes" className={buttonVariants({ className: 'mt-4' })}>
        카탈로그 보기
      </Link>
    </>
  );
}
