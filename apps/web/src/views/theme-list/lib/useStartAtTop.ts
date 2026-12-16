'use client';

import { useLayoutEffect } from 'react';
import { shouldStartAtTop } from './startAtTop';

// 문서마다 한 번만 판단한다. 사이트 안에서 다시 그려질 때는 브라우저가 지킨 자리를 둔다(BB-3)
let hasRenderedInDocument = false;

function readNavigationType(): string | null {
  const [entry] = performance.getEntriesByType('navigation');
  return entry instanceof PerformanceNavigationTiming ? entry.type : null;
}

/**
 * 새로고침이나 뒤로 가기로 문서를 새로 받았으면 맨 위에서 시작한다.
 * 목록은 처음 24개부터 다시 받아서, 브라우저가 되돌리는 예전 자리는 목록 중간이 된다(BB-10).
 * 목록 끝을 재는 훅보다 먼저 불러야 한다. 그래야 되돌린 자리에서 다음 쪽을 부르지 않는다.
 */
export function useStartAtTop() {
  useLayoutEffect(() => {
    const isFirstRender = !hasRenderedInDocument;
    hasRenderedInDocument = true;
    if (!shouldStartAtTop({ navigationType: readNavigationType(), isFirstRender })) return;

    // 브라우저는 load 뒤에 자리를 되돌린다. 그 전이면 되돌리기를 잠깐 끄고, 끝나면 다시 켠다.
    // 켜 두지 않으면 사이트 안에서 뒤로 왔을 때 이 화면의 자리를 잃는다
    if (document.readyState !== 'complete') {
      history.scrollRestoration = 'manual';
      window.addEventListener(
        'load',
        () => {
          history.scrollRestoration = 'auto';
        },
        { once: true },
      );
    }
    window.scrollTo({ top: 0 });
  }, []);
}
