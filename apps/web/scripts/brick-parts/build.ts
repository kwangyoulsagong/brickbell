/**
 * LDraw 부품을 쌓기 화면에서 쓰는 모양과 작은 그림으로 바꾸고, 테마마다 쓰인 부품을 센다.
 *
 *   pnpm brick:parts <LDraw 폴더> <카탈로그 CSV 폴더> <부품 CSV 폴더>
 *
 * list.json 에 없는 부품은 만들지 않는다. 뺀 부품과 이유는 excluded.json 에 있다.
 * 테마 묶음은 우리 서버에 묻는다. pnpm dev 를 켜 두고 실행한다.
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { LdrawLibrary, type Point, type Stud, type Triangle } from '../ldraw/ldraw.ts';
import { drawThumbnail } from '../ldraw/thumbnail.ts';
import { toScreenAxes } from '../ldraw/turn.ts';
import { bottomSockets } from './bottomSockets.ts';
import { encodeBrick, isAligned, type PinSocket } from './brickFile.ts';
import { boundsOf, FACINGS } from './facing.ts';
import { countSets, readLdrawNumbers } from './setCounts.ts';
import { findSockets, type Socket } from './sockets.ts';
import { findBody, isInsideBody, type Box } from './volume.ts';

type ListedSocket = [x: number, y: number, z: number, facing: number];

interface ListedBrick {
  id: string;
  kind: string;
  /** 자동으로 찾지 못한 받는 자리. bottom 이면 밑면의 칸마다 하나씩 만든다 */
  sockets?: 'bottom' | ListedSocket[];
  /** 보석처럼 가는 핀으로 꽂는 것. 속이 뚫린 스터드에만 들어간다 */
  pin?: ListedSocket;
}

interface ExcludedBrick {
  id: string;
  reason: string;
  sameAs?: string;
}

interface Theme {
  name: string;
  slug: string;
  group: string;
}

const WEB = join(import.meta.dirname, '../..');
const PARTS = join(WEB, 'public/brick/parts');
const THEMES = join(WEB, 'public/brick/themes');
const MODEL = join(WEB, 'src/entities/brick/model');
const API_ORIGIN = process.env.API_ORIGIN ?? 'http://127.0.0.1:4800';
const LICENSE = /CC BY 4\.0/;
const BASEPLATE = 'baseplate';
const STUD_HEIGHT = 4;
const PIN_SLACK = 2;
const credit = (author: string) => author.replace(/\s*\[.*\]$/, '');

const readJson = <Value>(name: string) => JSON.parse(readFileSync(join(import.meta.dirname, name), 'utf8')) as Value;
const list = readJson<ListedBrick[]>('list.json');
const excluded = readJson<ExcludedBrick[]>('excluded.json');

const turnTriangles = (triangles: readonly Triangle[]) =>
  triangles.map(([a, b, c]): Triangle => [toScreenAxes(a), toScreenAxes(b), toScreenAxes(c)]);
const atPoint = ([x, y, z, facing]: ListedSocket): PinSocket => ({ at: [x, y, z], facing });

function socketsOf(listed: ListedBrick, triangles: readonly Triangle[]): Socket[] {
  // 바닥판은 바닥에만 놓는다
  if (listed.kind === BASEPLATE) return [];
  const found = findSockets(triangles);
  if (!listed.sockets) return found;
  const written =
    listed.sockets === 'bottom'
      ? bottomSockets(triangles)
      : listed.sockets.map((socket) => ({ ...atPoint(socket), grips: true }));
  return [...found.filter(({ facing }) => !written.some((socket) => socket.facing === facing)), ...written];
}

/** 핀은 스터드 속으로 들어간다. 몸에서 빼야 밑에 있는 브릭과 겹치지 않는다 */
function withoutPin(body: Box[], pin: PinSocket): Box[] {
  const out = FACINGS[pin.facing];
  const axis = out?.findIndex((value) => value !== 0);
  if (!out || axis === undefined || axis < 0) return body;
  const sign = out[axis] ?? 1;
  // 스터드 끝에 몸이 닿는다
  const edge = (pin.at[axis] ?? 0) - sign * STUD_HEIGHT;
  const clamp = (point: Point): Point => {
    const moved: [number, number, number] = [...point];
    const inner = sign > 0 ? Math.min(moved[axis] ?? 0, edge) : Math.max(moved[axis] ?? 0, edge);
    // 칸의 경계가 스터드 끝과 조금 어긋나도 딱 닿게 한다
    moved[axis] = Math.abs(inner - edge) < PIN_SLACK ? edge : inner;
    return moved;
  };
  return body
    .map(({ low, high }) => ({ low: clamp(low), high: clamp(high) }))
    .filter(({ low, high }) => (high[axis] ?? 0) - (low[axis] ?? 0) > 0.5);
}

async function buildPart(library: LdrawLibrary, listed: ListedBrick) {
  const brick = library.readBrick(listed.id);
  if (!LICENSE.test(brick.license)) throw new Error(`라이선스가 달라요: ${listed.id}`);
  const whole = turnTriangles(library.readPart(listed.id).triangles);
  const triangles = turnTriangles(brick.triangles);
  const studs = brick.studs.map((stud): Stud => ({
    ...stud,
    at: toScreenAxes(stud.at),
    direction: toScreenAxes(stud.direction),
  }));
  const sockets = socketsOf(listed, whole);
  const pins = listed.pin ? [atPoint(listed.pin)] : [];
  const solid = findBody({ triangles: whole, bounds: boundsOf(triangles), studs, sockets });
  const body = pins.reduce(withoutPin, solid);
  const isConnectable = studs.some(isAligned) || pins.length > 0 || sockets.some(({ grips }) => grips);
  if (!isConnectable && listed.kind !== BASEPLATE)
    throw new Error(`끼울 곳이 없어요. list.json 의 ${listed.id} 에 sockets 를 적어 주세요`);
  if (body.length === 0) throw new Error(`몸이 비어 있어요: ${listed.id}`);

  writeFileSync(
    join(PARTS, `${listed.id}.bin`),
    encodeBrick({
      triangles,
      edges: brick.edges.map(([from, to]) => [toScreenAxes(from), toScreenAxes(to)] as const),
      studs,
      sockets: sockets.filter((socket) => socket.grips || isInsideBody(socket, body)),
      pins,
      body,
    }),
  );
  writeFileSync(join(PARTS, `${listed.id}.webp`), await drawThumbnail(whole));
  return { id: listed.id, name: brick.name, kind: listed.kind, author: credit(brick.author) };
}

async function fetchThemes(): Promise<Theme[]> {
  const response = await fetch(`${API_ORIGIN}/graphql`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query: '{ themes { name slug group } }' }),
  });
  const { data } = (await response.json()) as { data?: { themes: Theme[] } };
  if (!data) throw new Error('서버가 테마를 주지 않았어요. pnpm dev 를 켜고 다시 실행해 주세요');
  return data.themes;
}

function keepOnly(folder: string, names: ReadonlySet<string>) {
  for (const file of readdirSync(folder)) {
    if (!names.has(file.replace(/\.\w+$/, ''))) rmSync(join(folder, file));
  }
}

const toRows = (rows: readonly unknown[]) => rows.map((row) => `    ${JSON.stringify(row)}`).join(',\n');

async function build(ldrawFolder: string, catalogFolder: string, partsFolder: string) {
  // 서버가 꺼져 있으면 오래 걸리는 일을 시작하기 전에 멈춘다
  const themes = await fetchThemes();
  for (const folder of [PARTS, THEMES, MODEL]) mkdirSync(folder, { recursive: true });

  const library = new LdrawLibrary(ldrawFolder);
  const built: Awaited<ReturnType<typeof buildPart>>[] = [];
  for (const listed of list) built.push(await buildPart(library, listed));
  keepOnly(PARTS, new Set(list.map(({ id }) => id)));

  const numbers = readLdrawNumbers(ldrawFolder);
  // 모양이 같아서 뺀 부품은 남긴 쪽으로 센다
  const replaced = new Map(excluded.flatMap(({ id, sameAs }) => (sameAs ? [[id, sameAs] as const] : [])));
  const listedIds = new Set(list.map(({ id }) => id));
  const ids = new Set([...numbers.ids].filter((id) => !replaced.has(id)));
  const counts = countSets(catalogFolder, partsFolder, { ids, movedTo: new Map([...numbers.movedTo, ...replaced]) });

  const rows = themes.flatMap(({ name, slug, group }) => {
    const parts = [...(counts.byTheme.get(name) ?? [])]
      .filter(([id]) => listedIds.has(id))
      .sort(([idA, a], [idB, b]) => b - a || idA.localeCompare(idB));
    if (parts.length === 0) return [];
    writeFileSync(join(THEMES, `${slug}.json`), `${JSON.stringify(parts.map(([id]) => id))}\n`);
    return [{ name, slug, group, count: parts.length }];
  });
  keepOnly(THEMES, new Set(rows.map(({ slug }) => slug)));
  writeFileSync(join(MODEL, 'themes.json'), `[\n${toRows(rows)}\n]\n`);

  const authors = [...new Set(built.map(({ author }) => author))].sort();
  const sorted = built
    .map(({ id, name, kind }) => ({ id, name, kind, sets: counts.everywhere.get(id) ?? 0 }))
    .sort((a, b) => b.sets - a.sets || a.id.localeCompare(b.id))
    .map(({ id, name, kind }) => [id, name, kind]);
  writeFileSync(
    join(MODEL, 'parts.json'),
    `{\n  "authors": ${JSON.stringify(authors)},\n  "parts": [\n${toRows(sorted)}\n  ]\n}\n`,
  );

  const unused = built.filter(({ id }) => !counts.everywhere.has(id)).length;
  console.log(`부품 ${built.length}개, 테마 ${rows.length}개를 만들었어요. 어느 세트에도 없는 부품은 ${unused}개예요`);
}

const [ldrawFolder, catalogFolder, partsFolder] = process.argv.slice(2);
if (!ldrawFolder || !catalogFolder || !partsFolder) {
  throw new Error('폴더 세 개를 적어 주세요. 예: pnpm brick:parts ~/Downloads/ldraw .data/catalog .data/catalog-parts');
}
await build(ldrawFolder, catalogFolder, partsFolder);
