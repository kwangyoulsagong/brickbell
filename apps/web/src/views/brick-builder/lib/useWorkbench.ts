'use client';

import { useEffect, useState, useSyncExternalStore } from 'react';
import type { BuildStore } from '@/entities/brick';
import { createWorkbench, type Paint } from '@/features/place-brick';

/** 고른 브릭, 들어가지 않는 자리의 윤곽, 바닥 격자의 색. 다크 모드에 따라 바뀌는 토큰이다 */
function readPaint(): Paint {
  const style = getComputedStyle(document.documentElement);
  const read = (name: string, fallback: string) => style.getPropertyValue(name).trim() || fallback;
  return {
    selected: read('--bb-border-focus', '#2f80ed'),
    error: read('--bb-feedback-error', '#b54e08'),
    grid: read('--bb-border-default', '#e5e8eb'),
  };
}

/** 처음 열면 저장해 둔 부품을 받고, 2×4 브릭을 손에 든다 */
const FIRST_HELD = '3001';

export function useWorkbench(store: BuildStore) {
  const [workbench] = useState(() => createWorkbench(store, readPaint));
  const state = useSyncExternalStore(workbench.subscribe, workbench.getState, workbench.getState);
  const build = useSyncExternalStore(store.subscribe, store.getState, store.getServerState);

  useEffect(() => {
    void store
      .load()
      .then(() => workbench.open())
      .then(() => {
        // 저장해 둔 부품을 받지 못했으면 쌓기가 쉰다. 손에 들지 않아야 그 안내가 남는다
        if (workbench.getState().isReady) void workbench.pick(FIRST_HELD);
      });
  }, [workbench, store]);

  useEffect(() => {
    workbench.sync(build);
  }, [workbench, build]);

  return { workbench, state, build };
}
