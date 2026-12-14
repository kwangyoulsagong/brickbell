'use client';

import { useFragment } from 'react-relay';
import { graphql } from 'relay-runtime';
import type { BrickTone } from '../lib/brickTone';
import type { SetCard_set$key } from './__generated__/SetCard_set.graphql';
import { BrickArt } from './BrickArt';

interface SetCardProps {
  set: SetCard_set$key;
  tone: BrickTone;
}

export function SetCard({ set: setKey, tone }: SetCardProps) {
  const set = useFragment(
    graphql`
      fragment SetCard_set on LegoSet {
        setNumber
        name
        releasedYear
        partCount
      }
    `,
    setKey,
  );

  return (
    <article>
      <BrickArt tone={tone} />
      <p className="text-14 text-secondary mt-3 leading-5">
        {set.setNumber} · {set.releasedYear}
      </p>
      <h2 lang="en" title={set.name} className="text-16 line-clamp-2 leading-6 font-bold wrap-anywhere">
        {set.name}
      </h2>
      <p className="text-14 text-secondary mt-1 leading-5">부품 {set.partCount.toLocaleString('ko-KR')}개</p>
    </article>
  );
}
