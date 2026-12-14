'use client';

import { useEffect, useState } from 'react';

/** 켜진 상태가 delay 를 넘겨 이어질 때만 true. 금방 끝나는 로딩에 빈 카드가 번쩍이지 않게 한다. */
export function useDelayedFlag(isOn: boolean, delayMilliseconds: number): boolean {
  const [hasWaited, setHasWaited] = useState(false);

  useEffect(() => {
    if (!isOn) return;
    const timer = setTimeout(() => setHasWaited(true), delayMilliseconds);
    return () => {
      clearTimeout(timer);
      setHasWaited(false);
    };
  }, [isOn, delayMilliseconds]);

  return isOn && hasWaited;
}
