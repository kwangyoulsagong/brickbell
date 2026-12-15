import { BRICK_KINDS, BRICK_THEMES, type BrickKind } from '@/entities/brick';

export const ALL = 'all';
export type KindFilter = BrickKind | typeof ALL;

export interface BrickFilter {
  /** 테마의 주소 이름. 모든 테마면 all */
  theme: string;
  kind: KindFilter;
}

/** 처음에는 모든 테마의 브릭을 연다 */
export const FIRST_FILTER: BrickFilter = { theme: ALL, kind: 'brick' };

/** 모르는 값이면 처음 상태로 연다 */
export function readFilter(params: URLSearchParams): BrickFilter {
  const theme = params.get('theme');
  const kind = params.get('kind');
  return {
    theme: BRICK_THEMES.some(({ slug }) => slug === theme) ? (theme ?? ALL) : FIRST_FILTER.theme,
    kind: kind === ALL || BRICK_KINDS.some(({ id }) => id === kind) ? (kind as KindFilter) : FIRST_FILTER.kind,
  };
}

export function writeFilter({ theme, kind }: BrickFilter): string {
  const params = new URLSearchParams();
  if (theme !== FIRST_FILTER.theme) params.set('theme', theme);
  if (kind !== FIRST_FILTER.kind) params.set('kind', kind);
  const search = params.toString();
  return search ? `?${search}` : '';
}
