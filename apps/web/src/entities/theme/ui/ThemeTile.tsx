'use client';

import Link from 'next/link';
import { useFragment } from 'react-relay';
import { graphql } from 'relay-runtime';
import { formatYears } from '../lib/formatYears';
import { themePath } from '../lib/themeAddress';
import type { ThemeTile_theme$key } from './__generated__/ThemeTile_theme.graphql';

export function ThemeTile({ theme }: { theme: ThemeTile_theme$key }) {
  const { name, sourceName, slug, setCount, firstYear, lastYear } = useFragment(
    graphql`
      fragment ThemeTile_theme on Theme {
        name
        sourceName
        slug
        setCount
        firstYear
        lastYear
      }
    `,
    theme,
  );
  const years = firstYear == null || lastYear == null ? '' : ` · ${formatYears(firstYear, lastYear)}`;

  return (
    <Link
      href={themePath({ slug })}
      // 칸이 150개라 화면에 보이는 대로 미리 받으면 서버가 바빠진다
      prefetch={false}
      className="bg-surface-card outline-focus flex h-full flex-col rounded-xl p-4 transition-transform duration-150 hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 active:scale-[.98] motion-reduce:transform-none motion-reduce:transition-none"
    >
      <span className="line-clamp-1 font-bold break-all md:line-clamp-2 md:wrap-anywhere md:break-keep">{name}</span>
      {/* 한글 이름이 없으면 위에 영어 이름이 있다. 자리는 남겨 칸 높이를 맞춘다. */}
      <span className="text-13 text-secondary h-5 truncate leading-5">{name === sourceName ? '' : sourceName}</span>
      <span className="text-13 text-secondary mt-auto pt-2 leading-5">
        {setCount.toLocaleString('ko-KR')}개{years}
      </span>
    </Link>
  );
}
