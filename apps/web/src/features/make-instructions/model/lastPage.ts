import { openKeyValueStore } from '@/shared/lib';
import type { InstructionPlan } from './plan';

/**
 * 쌓은 것과 같은 표에 따로 된 줄로 적는다. 쌓은 것에 칸을 더하면
 * 장을 넘길 때마다 50,000개 작품(1.6MB)을 다시 써야 한다
 */
const STORAGE_KEY = 'brickbell-instructions:1';
const DATABASE = 'brickbell';
const TABLE = 'builds';

/** 단계를 끊거나 지우면 전체 장 번호가 바뀌므로 섹션과 그 안의 몇째 장인지로 기억한다 */
export interface LastPage {
  section: number;
  offset: number;
}

const isLastPage = (value: unknown): value is LastPage =>
  typeof value === 'object' &&
  value !== null &&
  'section' in value &&
  'offset' in value &&
  Number.isInteger(value.section) &&
  Number.isInteger(value.offset);

let table: ReturnType<typeof openKeyValueStore> | null = null;
const tableOf = () => (table ??= openKeyValueStore(DATABASE, TABLE));

/** 없거나 읽지 못하면 null. 그때는 첫 장을 연다 */
export async function readLastPage(): Promise<LastPage | null> {
  try {
    const saved = await tableOf().get(STORAGE_KEY);
    const parsed: unknown = saved ? JSON.parse(saved) : null;
    return isLastPage(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** 적지 못하면 false. 다음에 열 때 첫 장이 열릴 뿐이라 알리지 않는다 */
export async function writeLastPage(page: LastPage): Promise<boolean> {
  try {
    await tableOf().set(STORAGE_KEY, JSON.stringify(page));
    return true;
  } catch {
    return false;
  }
}

export function lastPageOf(plan: InstructionPlan, index: number): LastPage {
  const section = plan.sections.findIndex(
    ({ firstPage, pageCount }) => index >= firstPage && index < firstPage + pageCount,
  );
  const firstPage = plan.sections[section]?.firstPage ?? 0;
  return { section: Math.max(0, section), offset: index - firstPage };
}

/** 그 장이 없어졌으면 그 섹션의 첫 장, 섹션도 없어졌으면 맨 첫 장 */
export function pageIndexOf(plan: InstructionPlan, last: LastPage | null): number {
  const summary = last ? plan.sections[last.section] : undefined;
  if (!last || !summary) return 0;
  return last.offset >= 0 && last.offset < summary.pageCount ? summary.firstPage + last.offset : summary.firstPage;
}
