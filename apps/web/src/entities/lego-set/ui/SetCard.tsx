'use client';

import { useFragment } from 'react-relay';
import { graphql } from 'relay-runtime';
import type { SetCard_set$key } from './__generated__/SetCard_set.graphql';
import { SetPicture } from './SetPicture';

interface SetCardProps {
  set: SetCard_set$key;
  /** 이름으로 장면을 정하지 못하면 테마의 장면을 쓴다 */
  themeSlug: string;
  /** 첫 줄의 사진은 스크롤을 기다리지 않고 받는다 */
  isFirstRow?: boolean;
}

export function SetCard({ set: setKey, themeSlug, isFirstRow = false }: SetCardProps) {
  const set = useFragment(
    graphql`
      fragment SetCard_set on LegoSet {
        setNumber
        name
        releasedYear
        partCount
        imageUrl
      }
    `,
    setKey,
  );

  return (
    <article className="bg-surface-card rounded-xl px-2 pt-2 pb-4 transition-transform duration-150 ease-[cubic-bezier(.2,.8,.2,1)] motion-safe:hover:-translate-y-1 motion-safe:active:scale-[.98]">
      <SetPicture set={set} themeSlug={themeSlug} isFirstRow={isFirstRow} />
      <div className="px-1 md:px-2">
        <p className="text-14 text-secondary mt-3 leading-5">
          {set.setNumber} · {set.releasedYear}
        </p>
        {/* 한 줄이어도 두 줄 자리를 비운다. 카드 높이가 모두 같아야 한다 */}
        <h2 lang="en" title={set.name} className="text-16 line-clamp-2 h-12 leading-6 font-bold wrap-anywhere">
          {set.name}
        </h2>
        <p className="text-14 text-secondary mt-1 leading-5">부품 {set.partCount.toLocaleString('ko-KR')}개</p>
      </div>
    </article>
  );
}
