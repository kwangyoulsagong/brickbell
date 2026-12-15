/**
 * LDraw 부품을 화면에서 쓰는 모양과 작은 그림으로 바꾼다.
 *
 *   pnpm figure:parts <LDraw 폴더>   모두 다시 만든다
 *   pnpm figure:parts --prune        list.json 에서 지운 부품만 없앤다. LDraw 가 없어도 된다
 *
 * list.json 에 없는 부품은 만들지 않는다. 캐릭터 전용인지 사람이 봐야 한다 — legal.md §3
 */
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { findGrip, placeInHand, type Grip } from './grip.ts';
import { LdrawLibrary, type LdrawPart, type Point, type Triangle } from '../ldraw/ldraw.ts';
import { encodeMesh, indexMesh } from '../ldraw/meshFile.ts';
import { drawThumbnail } from '../ldraw/thumbnail.ts';

interface ListedPart {
  id: string;
  kind: string;
  group?: string;
  /** 손에 드는 것에서 자동으로 찾은 자리가 어색할 때 사람이 고친 값 */
  grip?: Grip;
  /** 몸에 다는 것은 돌린 다음 옮긴다. 화면 축(위가 +y, 앞이 +z)의 LDraw 길이다 */
  turn?: Point;
  move?: Point;
  /** 왼발과 오른발처럼 파일이 나뉜 것을 한 벌로 만든다 */
  with?: string[];
  withMove?: Point;
  /** 거울에 비춘 것을 하나 더 만들어 양쪽에 단다 */
  isPair?: boolean;
  /** 왼쪽 팔만 있는 부품을 오른쪽 팔로 뒤집는다 */
  isFlipped?: boolean;
  /** 우산과 대걸레는 막대를 끼워야 들 수 있다. 막대 윗끝의 높이를 LDraw 좌표로 적는다 */
  rod?: number;
  /** 얼굴을 덮는 투명한 헬멧 */
  isClear?: boolean;
  /** 이 부품을 달면 가려지는 몸 */
  covers?: string[];
  /** 머리 위나 모자 꼭대기에 얹는다. 높이는 화면에서 정한다 */
  rests?: boolean;
}

interface Catalog {
  authors: string[];
  parts: {
    id: string;
    name: string;
    kind: string;
    group?: string;
    isClear?: boolean;
    rests?: boolean;
    covers?: string[];
    authors: number[];
  }[];
}

const WEB = join(import.meta.dirname, '../..');
const OUTPUT = join(WEB, 'public/figure/parts');
const CATALOG = join(WEB, 'src/entities/figure/model/parts.json');
/** 길이 80LDU 막대. 실물에서도 이것을 끼운다 */
const ROD = '30374';
/** "이름 [아이디]" 에서 이름만 적는다 */
const credit = (author: string) => author.replace(/\s*\[.*\]$/, '');
const LICENSE = /CC BY 4\.0/;

const list = JSON.parse(readFileSync(join(import.meta.dirname, 'list.json'), 'utf8')) as ListedPart[];

const mapPoints = (triangles: Triangle[], move: (point: Point) => Point) =>
  triangles.map(([a, b, c]): Triangle => [move(a), move(b), move(c)]);
const mirror = (triangles: Triangle[]) =>
  // 뒤집으면 면의 앞뒤도 바뀐다. 점 순서를 바꿔서 되돌린다
  mapPoints(triangles, ([x, y, z]) => [-x, y, z]).map(([a, b, c]): Triangle => [a, c, b]);

/** 옆에 두는 것은 바닥에 놓고 팔에 닿지 않게 띄운다. 피겨보다 훨씬 넓으면 뒤에 둔다 */
const BESIDE_EDGE = -36;
const BEHIND_EDGE = -34;
const WIDEST_BESIDE = 130;

function standBeside(triangles: Triangle[]): Triangle[] {
  const range = (axis: 0 | 1 | 2) => {
    const values = triangles.flat().map((point) => point[axis]);
    return [values.reduce((a, b) => Math.min(a, b)), values.reduce((a, b) => Math.max(a, b))] as const;
  };
  const [[left, right], [bottom], [back, front]] = [range(0), range(1), range(2)];
  const isWide = right - left > WIDEST_BESIDE;
  const move: Point = isWide
    ? [-(left + right) / 2, -bottom, BEHIND_EDGE - front]
    : [BESIDE_EDGE - right, -bottom, -(back + front) / 2];
  return mapPoints(triangles, ([x, y, z]) => [x + move[0], y + move[1], z + move[2]]);
}

function placeOnBody(
  { kind, turn, move = [0, 0, 0], isPair, isFlipped }: ListedPart,
  triangles: Triangle[],
): Triangle[] {
  const placed = mapPoints(triangles, (point) => {
    const [x, y, z] = placeInHand(point, turn ? { turn } : {});
    return [x + move[0], y + move[1], z + move[2]];
  });
  if (kind === 'beside') return standBeside(placed);
  if (isFlipped) return mirror(placed);
  return isPair ? [...placed, ...mirror(placed)] : placed;
}

function placePart(listed: ListedPart, { triangles, bars }: LdrawPart): Triangle[] {
  if (listed.kind !== 'handheld') {
    // 화살통과 터키모자처럼 돌리거나 옮겨야 하는 예전 항목은 grip 에 적혀 있다
    const { grip } = listed;
    return grip ? mapPoints(triangles, (point) => placeInHand(point, grip)) : placeOnBody(listed, triangles);
  }
  const grip = { ...findGrip(triangles, bars), ...listed.grip };
  if (!grip.at) throw new Error(`쥐는 자리가 없어요. list.json 의 ${listed.id} 에 grip.at 을 적어 주세요`);
  return mapPoints(triangles, (point) => placeInHand(point, grip));
}

function writeCatalog(catalog: Catalog) {
  const rows = catalog.parts.map((part) => `    ${JSON.stringify(part)}`).join(',\n');
  writeFileSync(CATALOG, `{\n  "authors": ${JSON.stringify(catalog.authors)},\n  "parts": [\n${rows}\n  ]\n}\n`);
}

function prune() {
  const ids = new Set(list.map(({ id }) => id));
  for (const file of readdirSync(OUTPUT)) {
    if (!ids.has(file.replace(/\.\w+$/, ''))) rmSync(join(OUTPUT, file));
  }
  const catalog = JSON.parse(readFileSync(CATALOG, 'utf8')) as Catalog;
  writeCatalog({ ...catalog, parts: catalog.parts.filter(({ id }) => ids.has(id)) });
}

async function build(folder: string) {
  const library = new LdrawLibrary(folder);
  const rod = library.readPart(ROD).triangles;
  const read = list.map((listed) => {
    const part = library.readPart(listed.id);
    const { rod: height, withMove: [dx, dy, dz] = [0, 0, 0] } = listed;
    if (height !== undefined) part.triangles.push(...mapPoints(rod, ([x, y, z]) => [x, y + height, z]));
    const companions = (listed.with ?? []).map((id) => library.readPart(id));
    for (const { triangles } of companions) {
      part.triangles.push(...mapPoints(triangles, ([x, y, z]) => [x + dx, y - dy, z - dz]));
    }
    return { listed, part, authors: [part, ...companions].map(({ author }) => credit(author)) };
  });
  const unlicensed = read.filter(({ part }) => !LICENSE.test(part.license)).map(({ listed }) => listed.id);
  if (unlicensed.length > 0) throw new Error(`라이선스가 달라요: ${unlicensed.join(', ')}`);

  mkdirSync(OUTPUT, { recursive: true });
  for (const { listed, part } of read) {
    const triangles = placePart(listed, part);
    writeFileSync(join(OUTPUT, `${listed.id}.bin`), encodeMesh(indexMesh(triangles)));
    writeFileSync(join(OUTPUT, `${listed.id}.webp`), await drawThumbnail(triangles));
  }

  const authors = [...new Set(read.flatMap((one) => one.authors))].sort();
  writeCatalog({
    authors,
    parts: read.map(({ listed: { id, kind, group, isClear, rests, covers }, part, authors: own }) => ({
      id,
      name: part.name.replace(/^(Minifig|Figure Friends|Figure Elves) /, ''),
      kind,
      ...(group ? { group } : {}),
      ...(isClear ? { isClear } : {}),
      ...(rests ? { rests } : {}),
      ...(covers?.length ? { covers } : {}),
      authors: [...new Set(own)].map((author) => authors.indexOf(author)),
    })),
  });
  prune();
  console.log(`부품 ${read.length}개를 만들었어요`);
}

const [target] = process.argv.slice(2);
if (target === '--prune') prune();
else if (target) await build(target);
else throw new Error('LDraw 폴더를 적어 주세요. 예: pnpm figure:parts ~/Downloads/ldraw');
