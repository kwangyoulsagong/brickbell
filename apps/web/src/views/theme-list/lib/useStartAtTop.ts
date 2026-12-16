'use client';

import { useEffect, useLayoutEffect } from 'react';
import { shouldStartAtTop } from './startAtTop';

// 문서마다 한 번만 판단한다. 사이트 안에서 다시 그려질 때는 브라우저가 지킨 자리를 둔다(BB-3)
let hasRenderedInDocument = false;

function readNavigationType(): string | null {
  const [entry] = performance.getEntriesByType('navigation');
  return entry instanceof PerformanceNavigationTiming ? entry.type : null;
}

function turnOnScrollRestoration() {
  history.scrollRestoration = 'auto';
}

function turnOffScrollRestoration() {
  history.scrollRestoration = 'manual';
}

function turnOnIfRestoredFromMemory(event: PageTransitionEvent) {
  if (event.persisted) turnOnScrollRestoration();
}

/**
 * 새로고침이나 뒤로 가기로 문서를 새로 받았으면 맨 위에서 시작한다.
 * 목록은 처음 24개부터 다시 받아서, 브라우저가 되돌리는 예전 자리는 목록 중간이 된다(BB-10).
 * 목록 끝을 재는 훅보다 먼저 불러야 한다. 그래야 되돌린 자리에서 다음 쪽을 부르지 않는다.
 */
export function useStartAtTop() {
  // Chrome 은 문서를 받기 시작할 때 되돌릴지 정한다. 새 문서 안에서 끄면 늦어서 예전 자리가 2~3프레임 보인다.
  // 그래서 목록 문서를 떠날 때 끄고, 메모리에 남았다 그대로 돌아오면 다시 켠다
  useEffect(() => {
    window.addEventListener('pagehide', turnOffScrollRestoration);
    window.addEventListener('pageshow', turnOnIfRestoredFromMemory);
    return () => {
      window.removeEventListener('pagehide', turnOffScrollRestoration);
      window.removeEventListener('pageshow', turnOnIfRestoredFromMemory);
    };
  }, []);

  useLayoutEffect(() => {
    const isFirstRender = !hasRenderedInDocument;
    hasRenderedInDocument = true;
    if (!shouldStartAtTop({ navigationType: readNavigationType(), isFirstRender })) return;

    // 떠날 때 꺼 둔 되돌리기를 다시 켠다. 켜 두지 않으면 사이트 안에서 뒤로 왔을 때 이 화면의 자리를 잃는다.
    // load 전이면 브라우저가 되돌리는 때가 지난 뒤에 켠다
    if (document.readyState === 'complete') {
      turnOnScrollRestoration();
    } else {
      turnOffScrollRestoration();
      window.addEventListener('load', turnOnScrollRestoration, { once: true });
    }
    // 떠날 때 끄지 못했으면 브라우저가 이미 되돌렸다. 여기서 바로잡는다
    window.scrollTo({ top: 0 });
  }, []);
}
