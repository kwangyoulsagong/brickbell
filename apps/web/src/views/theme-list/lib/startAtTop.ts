/** 브라우저가 이전 스크롤 자리를 되돌리는 열린 방법. 목록은 처음부터 다시 받아서 그 자리가 맞지 않는다 */
const RESTORING_NAVIGATION_TYPES: readonly string[] = ['reload', 'back_forward'];

interface StartAtTopInput {
  /** `PerformanceNavigationTiming.type`. 읽지 못하면 null */
  navigationType: string | null;
  /** 문서를 받은 뒤 테마 목록이 처음 그려지는가. 사이트 안에서 오가면 false 다 */
  isFirstRender: boolean;
}

export function shouldStartAtTop({ navigationType, isFirstRender }: StartAtTopInput): boolean {
  if (!isFirstRender || navigationType === null) return false;
  return RESTORING_NAVIGATION_TYPES.includes(navigationType);
}
