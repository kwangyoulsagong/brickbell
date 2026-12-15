import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

type Row = Record<string, string>;

/** 값 안에 쉼표와 따옴표가 들어 있는 CSV 를 읽는다 */
export function parseCsv(text: string): Row[] {
  const rows: string[][] = [[]];
  let value = '';
  let isQuoted = false;
  const endValue = () => {
    rows.at(-1)?.push(value);
    value = '';
  };
  for (let index = 0; index < text.length; index++) {
    const letter = text[index] ?? '';
    if (isQuoted) {
      if (letter !== '"') value += letter;
      else if (text[index + 1] === '"') value += text[++index];
      else isQuoted = false;
    } else if (letter === '"') isQuoted = true;
    else if (letter === ',') endValue();
    else if (letter === '\n') {
      endValue();
      rows.push([]);
    } else if (letter !== '\r') value += letter;
  }
  if (value || rows.at(-1)?.length) endValue();
  const [names = [], ...records] = rows.filter(({ length }) => length > 0);
  return records.map((record) => Object.fromEntries(names.map((name, column) => [name, record[column] ?? ''])));
}

const readTable = (folder: string, name: string) =>
  parseCsv(gunzipSync(readFileSync(join(folder, `${name}.csv.gz`))).toString('utf8'));

/** 무늬가 찍힌 부품 번호의 꼬리. 모양은 무늬가 없는 것과 같다 */
const PRINT_SUFFIX = /(?:pr|pat|pb|ps)\w*$/;
const MOST_RELATIVES = 60;
/** 무늬(P), 조립 묶음이 아닌 짝(T), 틀이 바뀐 것(M), 대신 쓰는 것(A) */
const SAME_SHAPE_RELATIONS = ['P', 'T', 'M', 'A'];

/** LDraw 에 있는 번호와, 이름이 바뀐 번호가 어디로 갔는지 */
export interface LdrawNumbers {
  ids: ReadonlySet<string>;
  movedTo: ReadonlyMap<string, string>;
}

export function readLdrawNumbers(folder: string): LdrawNumbers {
  const ids = new Set<string>();
  const movedTo = new Map<string, string>();
  for (const file of readdirSync(join(folder, 'parts'))) {
    if (!file.toLowerCase().endsWith('.dat')) continue;
    const id = file.slice(0, -'.dat'.length).toLowerCase();
    const lines = readFileSync(join(folder, 'parts', file), 'utf8').split(/\r?\n/);
    const title = (lines[0] ?? '').replace(/^0\s+/, '').replace(/\s+/g, ' ').trim();
    const type = lines.find((line) => line.startsWith('0 !LDRAW_ORG'))?.slice('0 !LDRAW_ORG '.length) ?? '';
    const moved = /^~Moved to (\S+)/.exec(title)?.[1];
    if (moved) movedTo.set(id, moved.toLowerCase().replace('.dat', ''));
    else if (type.includes('Alias') || title.startsWith('=')) {
      const target = lines
        .find((line) => line.startsWith('1 '))
        ?.split(/\s+/)[14]
        ?.toLowerCase();
      if (target) movedTo.set(id, target.replace('.dat', ''));
    } else if (/^(?:Part|Shortcut)/.test(type) && !/^[~_=|]/.test(title) && !/Pattern|Sticker/.test(title)) {
      if (!/p[0-9a-z]+(?:c\d+)?$/.test(id)) ids.add(id);
    }
  }
  return { ids, movedTo };
}

/** Rebrickable 번호를 모양이 같은 LDraw 번호로 바꾼다 */
function createMatcher({ ids, movedTo }: LdrawNumbers, relations: readonly Row[]) {
  const relatives = new Map<string, string[]>();
  const relate = (from: string, to: string) => relatives.set(from, [...(relatives.get(from) ?? []), to]);
  for (const { rel_type: type = '', child_part_num: child = '', parent_part_num: parent = '' } of relations) {
    if (!SAME_SHAPE_RELATIONS.includes(type)) continue;
    relate(child, parent);
    if (type === 'M' || type === 'A') relate(parent, child);
  }
  const settle = (id: string) => {
    let current: string | undefined = id;
    for (let hop = 0; current && hop < 4; hop++) {
      if (ids.has(current)) return current;
      current = movedTo.get(current);
    }
    return null;
  };
  const matchOwn = (number: string) => {
    const id = number.toLowerCase();
    const base = id.replace(PRINT_SUFFIX, '');
    const candidates = [id, base, base.replace(/[a-z]$/, ''), ...['a', 'b', 'c', 'd'].map((letter) => base + letter)];
    for (const candidate of candidates) {
      const settled = settle(candidate);
      if (settled) return settled;
    }
    return null;
  };
  return (number: string): string | null => {
    const seen = new Set([number]);
    for (const next of seen) {
      const own = matchOwn(next);
      if (own) return own;
      if (seen.size >= MOST_RELATIVES) return null;
      for (const relative of relatives.get(next) ?? []) seen.add(relative);
    }
    return null;
  };
}

export interface SetCounts {
  /** 부품이 들어 있던 세트 수. 같은 세트에 여러 번 나와도 한 번만 센다 */
  everywhere: Map<string, number>;
  byTheme: Map<string, Map<string, number>>;
}

/** 맨 위 테마마다 부품이 몇 개의 세트에 들어 있었는지 센다 */
export function countSets(catalogFolder: string, partsFolder: string, numbers: LdrawNumbers): SetCounts {
  const themes = new Map(readTable(catalogFolder, 'themes').map((row) => [row.id, row]));
  const rootName = (id = ''): string => {
    const theme = themes.get(id);
    return theme?.parent_id ? rootName(theme.parent_id) : (theme?.name ?? '');
  };
  const themeOfSet = new Map(readTable(catalogFolder, 'sets').map((row) => [row.set_num, rootName(row.theme_id)]));
  const setOfInventory = new Map(readTable(partsFolder, 'inventories').map((row) => [row.id, row.set_num]));
  const match = createMatcher(numbers, readTable(partsFolder, 'part_relationships'));
  const matched = new Map<string, string | null>();
  const counted = new Set<string>();
  const counts: SetCounts = { everywhere: new Map(), byTheme: new Map() };

  for (const { inventory_id: inventory, part_num: number = '' } of readTable(partsFolder, 'inventory_parts')) {
    const set = setOfInventory.get(inventory);
    const theme = themeOfSet.get(set);
    if (!theme) continue;
    if (!matched.has(number)) matched.set(number, match(number));
    const id = matched.get(number);
    const key = `${set} ${id}`;
    if (!id || counted.has(key)) continue;
    counted.add(key);
    const inTheme = counts.byTheme.get(theme) ?? new Map<string, number>();
    counts.byTheme.set(theme, inTheme.set(id, (inTheme.get(id) ?? 0) + 1));
    counts.everywhere.set(id, (counts.everywhere.get(id) ?? 0) + 1);
  }
  return counts;
}
