export const CATALOG_PATH = '/themes';

export const THEME_SORTS = [
  { value: 'NEWEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순' },
] as const;

export type ThemeSort = (typeof THEME_SORTS)[number]['value'];

export interface ThemeAddress {
  slug: string;
  sort: ThemeSort;
}

const OLDEST_PARAM = 'oldest';

/** 모르는 값이 오면 최신순으로 본다 */
export function parseSort(param: string | string[] | undefined): ThemeSort {
  return param === OLDEST_PARAM ? 'OLDEST' : 'NEWEST';
}

export function themePath({ slug, sort }: ThemeAddress): string {
  return `${CATALOG_PATH}/${slug}${sort === 'OLDEST' ? `?sort=${OLDEST_PARAM}` : ''}`;
}
