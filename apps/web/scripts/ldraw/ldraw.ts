import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export type Point = readonly [number, number, number];
export type Triangle = readonly [Point, Point, Point];
export type Line = readonly [Point, Point];

/** 손이 쥘 수 있는 막대. 원통의 시작점과 끝점이다 */
export interface Bar {
  start: Point;
  end: Point;
}

/** 끼우는 스터드. at 은 튀어나오기 시작하는 곳이고 direction 은 튀어나온 쪽이다 */
export interface Stud {
  at: Point;
  direction: Point;
  isHollow: boolean;
  /** 흔한 스터드라 모양을 따로 빼 두었다. false 면 부품 모양에 들어 있다 */
  isShared: boolean;
}

export interface LdrawPart {
  name: string;
  author: string;
  license: string;
  triangles: Triangle[];
  bars: Bar[];
}

/** 쌓기에 쓰는 부품. 흔한 스터드를 뺀 모양과 모서리 선, 스터드 자리 */
export interface LdrawBrick extends LdrawPart {
  edges: Line[];
  studs: Stud[];
}

/** LDraw 의 1형 줄과 같은 순서다. 옮긴 거리 셋, 그다음 3×3 행렬 */
type Placement = readonly number[];

/** 손에 맞는 막대는 지름이 8LDU 다 */
const BAR_RADIUS = 4;
const BAR_RADIUS_TOLERANCE = 0.15;
const CYLINDER = /(?:^|\\)\d-\d+cyl[a-z0-9]*\.dat$/i;
/** 튀어나온 스터드. 밑면의 관(stud3, stud4)과 크기가 다른 듀플로 스터드는 들어가지 않는다 */
const STUD = /^(?:8\\)?(?:stud|stu2)(?:a|2|2a|6|6a|9|10|13|15|17|17a|26|el|h|hl|hr|p01|x|xa)?\.dat$/i;
const HOLLOW_STUD = /^(?:8\\)?(?:stud|stu2)(?:2|2a|6|6a|9|17|17a)\.dat$/i;
const SHARED_STUD = /^(?:8\\)?(?:stud|stu2)(?:a|2|2a|26)?\.dat$/i;
const STUD_HEIGHT = 4;
const IN_PLACE: Placement = [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1];

function place(placement: Placement, [x, y, z]: Point): Point {
  const [dx = 0, dy = 0, dz = 0, a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = placement;
  return [a * x + b * y + c * z + dx, d * x + e * y + f * z + dy, g * x + h * y + i * z + dz];
}

function combine(outer: Placement, inner: Placement): Placement {
  const axis = (column: number): Point => [inner[3 + column] ?? 0, inner[6 + column] ?? 0, inner[9 + column] ?? 0];
  const origin = place(outer, [inner[0] ?? 0, inner[1] ?? 0, inner[2] ?? 0]);
  const turned = [0, 1, 2].map((column) => {
    const [x, y, z] = place([0, 0, 0, ...outer.slice(3)], axis(column));
    return [x, y, z];
  });
  return [...origin, ...[0, 1, 2].flatMap((row) => turned.map((column) => column[row] ?? 0))];
}

function isMirrored(placement: Placement): boolean {
  const [a = 0, b = 0, c = 0, d = 0, e = 0, f = 0, g = 0, h = 0, i = 0] = placement.slice(3);
  return a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g) < 0;
}

function findBar(placement: Placement): Bar | null {
  const start = place(placement, [0, 0, 0]);
  const radius = (point: Point) =>
    Math.hypot(...place(placement, point).map((value, axis) => value - (start[axis] ?? 0)));
  const isGrippable = [radius([1, 0, 0]), radius([0, 0, 1])].every(
    (size) => Math.abs(size - BAR_RADIUS) < BAR_RADIUS_TOLERANCE,
  );
  return isGrippable ? { start, end: place(placement, [0, 1, 0]) } : null;
}

function findStud(file: string, placement: Placement): Stud {
  const base = place(placement, [0, 0, 0]);
  const tip = place(placement, [0, -STUD_HEIGHT, 0]);
  const reach = tip.map((value, axis) => value - (base[axis] ?? 0));
  const height = Math.hypot(...reach);
  const direction: Point = [(reach[0] ?? 0) / height, (reach[1] ?? 0) / height, (reach[2] ?? 0) / height];
  return {
    // 길게 늘여 쓴 스터드도 끝의 4LDU 만 다른 브릭에 들어간다
    at: [tip[0] - direction[0] * STUD_HEIGHT, tip[1] - direction[1] * STUD_HEIGHT, tip[2] - direction[2] * STUD_HEIGHT],
    direction,
    isHollow: HOLLOW_STUD.test(file),
    isShared: SHARED_STUD.test(file) && Math.abs(height - STUD_HEIGHT) < 0.01,
  };
}

/** 받아서 풀어 둔 LDraw 라이브러리를 읽는다. 파일 이름은 대소문자를 가리지 않는다 */
export class LdrawLibrary {
  private readonly paths = new Map<string, string>();
  private readonly lines = new Map<string, string[]>();

  constructor(folder: string) {
    for (const base of ['parts', 'p']) {
      for (const entry of readdirSync(join(folder, base), { recursive: true, encoding: 'utf8' })) {
        const key = entry.replaceAll('/', '\\').toLowerCase();
        if (key.endsWith('.dat') && !this.paths.has(key)) this.paths.set(key, join(folder, base, entry));
      }
    }
  }

  readPart(id: string): LdrawPart {
    const part = this.readHeader(id);
    this.collect(`${id}.dat`, IN_PLACE, false, part);
    return part;
  }

  readBrick(id: string): LdrawBrick {
    const brick: LdrawBrick = { ...this.readHeader(id), edges: [], studs: [] };
    this.collect(`${id}.dat`, IN_PLACE, false, brick, brick);
    return brick;
  }

  private readHeader(id: string): LdrawPart {
    const file = `${id}.dat`;
    const header = this.readLines(file);
    const field = (label: string) =>
      header
        .find((line) => line.startsWith(`0 ${label}`))
        ?.slice(label.length + 2)
        .trim();
    return {
      name: (header[0] ?? '').replace(/^0\s+/, '').replace(/\s+/g, ' ').trim(),
      author: field('Author:') ?? '',
      license: field('!LICENSE') ?? '',
      triangles: [],
      bars: [],
    };
  }

  private readLines(file: string): string[] {
    const key = file.replaceAll('/', '\\').toLowerCase();
    const known = this.lines.get(key);
    if (known) return known;
    const path = this.paths.get(key);
    if (!path) throw new Error(`LDraw 파일이 없어요: ${file}`);
    const lines = readFileSync(path, 'utf8')
      .split(/\r?\n/)
      .map((line) => line.trim());
    this.lines.set(key, lines);
    return lines;
  }

  /** 부품이 부르는 파일까지 따라가서 면을 모은다. 면의 앞뒤(BFC)를 지켜야 겉과 속이 뒤집히지 않는다 */
  private collect(
    file: string,
    placement: Placement,
    isFlipped: boolean,
    into: LdrawPart,
    brick: LdrawBrick | null = null,
  ): void {
    let isClockwise = false;
    let invertsNext = false;

    for (const line of this.readLines(file)) {
      const words = line.split(/\s+/);
      const numbers = words.slice(2).map(Number);

      if (words[0] === '0' && words[1] === 'BFC') {
        if (words.includes('INVERTNEXT')) invertsNext = true;
        if (words.includes('CW')) isClockwise = true;
        if (words.includes('CCW')) isClockwise = false;
      } else if (words[0] === '1') {
        const child = words.slice(14).join(' ');
        const childPlacement = combine(placement, numbers.slice(0, 12));
        const bar = CYLINDER.test(child) ? findBar(childPlacement) : null;
        if (bar) into.bars.push(bar);
        const stud = brick && STUD.test(child) ? findStud(child, childPlacement) : null;
        if (stud) brick?.studs.push(stud);
        if (!stud?.isShared) this.collect(child, childPlacement, isFlipped !== invertsNext, into, brick);
        invertsNext = false;
      } else if (words[0] === '2' && brick) {
        const [x1 = 0, y1 = 0, z1 = 0, x2 = 0, y2 = 0, z2 = 0] = numbers;
        brick.edges.push([place(placement, [x1, y1, z1]), place(placement, [x2, y2, z2])]);
      } else if (words[0] === '3' || words[0] === '4') {
        const corners = Array.from({ length: Number(words[0]) }, (_, corner) =>
          place(placement, [numbers[corner * 3] ?? 0, numbers[corner * 3 + 1] ?? 0, numbers[corner * 3 + 2] ?? 0]),
        );
        if ((isClockwise !== isFlipped) !== isMirrored(placement)) corners.reverse();
        const [first, second, third, fourth] = corners;
        if (first && second && third) into.triangles.push([first, second, third]);
        if (first && third && fourth) into.triangles.push([first, third, fourth]);
      }
    }
  }
}
