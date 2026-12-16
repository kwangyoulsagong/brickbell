/** 카드에서 그림을 뺀 높이. 위 여백 8 + 12 + 번호 20 + 이름 두 줄 48 + 4 + 부품 수 20 + 아래 여백 16 */
const CARD_TEXT_HEIGHT = 128;
/** 그림 좌우 여백 8 + 8 */
const PICTURE_SIDE_PADDING = 16;
const PICTURE_RATIO = 3 / 4;

export interface GridShape {
  listWidth: number;
  columnCount: number;
  gap: number;
}

export interface RowWindow {
  firstRow: number;
  /** 그리는 마지막 줄의 다음 줄 */
  endRow: number;
  paddingTop: number;
  paddingBottom: number;
}

/** 카드 한 줄과 아래 간격을 더한 높이. 카드 높이가 모두 같아서 재지 않고 폭으로 안다 */
export function calculateRowHeight({ listWidth, columnCount, gap }: GridShape): number {
  const cardWidth = (listWidth - gap * (columnCount - 1)) / columnCount;
  return (cardWidth - PICTURE_SIDE_PADDING) * PICTURE_RATIO + CARD_TEXT_HEIGHT + gap;
}

interface RowWindowInput {
  rowHeight: number;
  rowCount: number;
  /** 화면 위에서 목록 위까지. 목록이 화면 위로 올라가면 음수 */
  listTop: number;
  viewportHeight: number;
  overscanRows: number;
}

/** 화면에 걸친 줄과 위아래 overscanRows 줄. 그리지 않는 줄은 여백으로 채워 전체 높이가 그대로다 */
export function calculateRowWindow({
  rowHeight,
  rowCount,
  listTop,
  viewportHeight,
  overscanRows,
}: RowWindowInput): RowWindow {
  const firstVisibleRow = Math.floor(-listTop / rowHeight);
  const endVisibleRow = Math.ceil((viewportHeight - listTop) / rowHeight);
  const firstRow = Math.min(rowCount, Math.max(0, firstVisibleRow - overscanRows));
  const endRow = Math.max(firstRow, Math.min(rowCount, endVisibleRow + overscanRows));
  return {
    firstRow,
    endRow,
    paddingTop: firstRow * rowHeight,
    paddingBottom: (rowCount - endRow) * rowHeight,
  };
}
