'use client';

import { useLayoutEffect, useRef, useState } from 'react';
import { calculateRowHeight, calculateRowWindow, type RowWindow } from './rowWindow';

/** 화면 위아래로 더 그리는 줄. 빠르게 내려도 빈 자리가 보이지 않을 만큼 */
const OVERSCAN_ROWS = 3;
/** 받아 둔 목록의 끝이 화면 아래 이 안으로 들어오면 다음 쪽을 부른다 */
const PREFETCH_DISTANCE = 1000;
/** SetGrid 가 4열로 바뀌는 폭. Tailwind md 와 같다 */
const WIDE_QUERY = '(min-width: 48rem)';

export interface VisibleRows {
  columnCount: number;
  /** null 이면 아직 재지 않아서 전부 그린다. 서버가 그린 HTML 과 맞춰야 한다 */
  rowWindow: RowWindow | null;
  isNearEnd: boolean;
}

const UNMEASURED: VisibleRows = { columnCount: 4, rowWindow: null, isNearEnd: false };

function isSameVisibleRows(previous: VisibleRows, next: VisibleRows): boolean {
  return (
    previous.columnCount === next.columnCount &&
    previous.isNearEnd === next.isNearEnd &&
    previous.rowWindow?.firstRow === next.rowWindow?.firstRow &&
    previous.rowWindow?.endRow === next.rowWindow?.endRow &&
    previous.rowWindow?.paddingTop === next.rowWindow?.paddingTop &&
    previous.rowWindow?.paddingBottom === next.rowWindow?.paddingBottom
  );
}

/** 창 스크롤을 따라 목록에서 그릴 줄을 고른다. 목록 끝이 가까운지도 알려 준다 */
export function useVisibleRows(itemCount: number) {
  const listRef = useRef<HTMLUListElement>(null);
  const [visibleRows, setVisibleRows] = useState(UNMEASURED);

  // 그리기 전에 잰다. 뒤로 왔을 때 브라우저가 되돌린 스크롤 자리에 맞춰 바로 그린다
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const wideQuery = window.matchMedia(WIDE_QUERY);
    let frame = 0;

    const measure = () => {
      frame = 0;
      const isWide = wideQuery.matches;
      const columnCount = isWide ? 4 : 2;
      const { top, bottom, width } = list.getBoundingClientRect();
      const rowHeight = calculateRowHeight({ listWidth: width, columnCount, gap: isWide ? 16 : 12 });
      const rowWindow = calculateRowWindow({
        rowHeight,
        rowCount: Math.ceil(itemCount / columnCount),
        listTop: top,
        viewportHeight: window.innerHeight,
        overscanRows: OVERSCAN_ROWS,
      });
      const next = { columnCount, rowWindow, isNearEnd: bottom - window.innerHeight < PREFETCH_DISTANCE };
      setVisibleRows((previous) => (isSameVisibleRows(previous, next) ? previous : next));
    };
    const scheduleMeasure = () => {
      if (frame === 0) frame = requestAnimationFrame(measure);
    };

    measure();
    window.addEventListener('scroll', scheduleMeasure, { passive: true });
    window.addEventListener('resize', scheduleMeasure);
    const observer = new ResizeObserver(scheduleMeasure);
    observer.observe(list);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', scheduleMeasure);
      window.removeEventListener('resize', scheduleMeasure);
      observer.disconnect();
    };
  }, [itemCount]);

  return { listRef, ...visibleRows };
}
