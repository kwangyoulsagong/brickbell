export const CATALOG_PATH = '/themes';

export const THEME_SORTS = [
  { value: 'NEWEST', label: '최신순' },
  { value: 'OLDEST', label: '오래된순' },
] as const;

export type ThemeSort = (typeof THEME_SORTS)[number]['value'];

export interface ThemeAddress {
  slug: string;
  sort: ThemeSort;
  /** 하위 테마의 원본 번호. 전체를 볼 때는 null */
  subTheme: number | null;
}

type AddressParam = string | string[] | undefined;

const OLDEST_PARAM = 'oldest';
// 서버가 받는 정수를 넘지 않는 길이
const SUB_THEME_PATTERN = /^[1-9]\d{0,8}$/;

/** 모르는 값이 오면 최신순으로 본다 */
export function parseSort(param: AddressParam): ThemeSort {
  return param === OLDEST_PARAM ? 'OLDEST' : 'NEWEST';
}

/** 번호가 아니면 전체로 본다 */
export function parseSubTheme(param: AddressParam): number | null {
  return typeof param === 'string' && SUB_THEME_PATTERN.test(param) ? Number(param) : null;
}

export function themePath({
  slug,
  sort = 'NEWEST',
  subTheme = null,
}: { slug: string } & Partial<ThemeAddress>): string {
  const params = new URLSearchParams();
  if (subTheme !== null) params.set('sub', `${subTheme}`);
  if (sort === 'OLDEST') params.set('sort', OLDEST_PARAM);
  const search = params.toString();
  return `${CATALOG_PATH}/${slug}${search ? `?${search}` : ''}`;
}
