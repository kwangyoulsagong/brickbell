import { FIGURE_THEMES } from '../model/themes';

const DAY_MILLISECONDS = 24 * 60 * 60 * 1000;
/** 한국은 서머타임이 없어서 늘 아홉 시간 빠르다 */
const KOREA_OFFSET_MILLISECONDS = 9 * 60 * 60 * 1000;

/** 한국 날짜만으로 정한다. 같은 날에는 누가 열어도 같다 */
export function todaysTheme(now: Date): string {
  const day = Math.floor((now.getTime() + KOREA_OFFSET_MILLISECONDS) / DAY_MILLISECONDS);
  return FIGURE_THEMES[day % FIGURE_THEMES.length] ?? FIGURE_THEMES[0];
}
