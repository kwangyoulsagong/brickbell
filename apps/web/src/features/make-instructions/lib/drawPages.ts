import { assemblyIdOf, findBrickPart, findColor, thumbnailUrl, type PartCount } from '@/entities/brick';
import { loadImage, tintImage } from '@/shared/lib';
import type { CoverPage, InstructionPlan, Picture, StepPage } from '../model/plan';
import type { Overlay, Point } from './overlay';

/** 150dpi 의 A4 */
export const PAGE = { width: 1240, height: 1754 } as const;
const MARGIN = 90;
const CONTENT_WIDTH = PAGE.width - MARGIN * 2;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';
const NUMBER_FONT = 'Outfit, "Pretendard Variable", Pretendard, sans-serif';
/** 종이에 찍히니 다크 모드와 상관없이 흰 종이에 검은 글자다 */
const INK = {
  primary: '#191f28',
  secondary: '#4e5968',
  card: '#f2f4f6',
  line: '#e5e8eb',
  arrow: '#1A1F29',
  assembly: '#C9CED6',
} as const;
const STEP_PICTURE = { width: CONTENT_WIDTH, height: 620 } as const;
const SLOT_HEIGHT = 800;
/** 덩어리 쪽은 맨 위에 덩어리 이름이 오므로 단계 칸을 이만큼 내리고, 쪽 아래 글에 닿지 않게 칸 사이를 줄인다 */
const ASSEMBLY_HEADER = 90;
const ASSEMBLY_SLOT_HEIGHT = 720;
const ROWS_PER_PAGE = 13;
const ROW_HEIGHT = 108;
const THUMBNAIL = 84;
/** 설명서 창의 단계 그림 폭. 작은 창은 이 폭에 맞춘 크기를 종이 그림에 맞게 키운다 */
const WINDOW_PICTURE_WIDTH = 600;
export const CALLOUT = { width: 200, height: 150, padding: 12, gap: 8 } as const;

export const COPY = {
  credit: '부품 모양: LDraw.org (CC BY 4.0), 고쳐 씀',
  site: 'BrickBell · LEGO Group 과 관계없는 팬 사이트',
  turned: '돌려서 보세요',
  finished: '다 만들면 이렇게 돼요',
} as const;

type Context = CanvasRenderingContext2D;

/** 한 그림을 그려 준다. overlay 는 그 그림 위에 겹칠 덩어리 윤곽과 화살표다 */
export interface RenderedPicture {
  canvas: HTMLCanvasElement;
  overlay: Overlay;
  isTurned: boolean;
  /** 새 브릭이 그림에서 차지하는 네모 */
  freshBox: { left: number; top: number; right: number; bottom: number } | null;
}
export type RenderPicture = (
  picture: Picture,
  style: 'step' | 'cover' | 'finished',
  width: number,
  height: number,
) => RenderedPicture;

function write(
  context: Context,
  text: string,
  x: number,
  y: number,
  size: number,
  weight = 500,
  color: string = INK.primary,
  font = FONT,
) {
  context.font = `${weight} ${size}px ${font}`;
  context.fillStyle = color;
  context.textAlign = 'left';
  context.fillText(text, x, y, CONTENT_WIDTH);
}

function newPage(): { canvas: HTMLCanvasElement; context: Context } {
  const canvas = Object.assign(document.createElement('canvas'), PAGE);
  const context = canvas.getContext('2d');
  if (!context) throw new Error('설명서를 그릴 캔버스를 만들지 못했다');
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, PAGE.width, PAGE.height);
  return { canvas, context };
}

/** 모든 장 아래에 출처와 독립 사이트라는 것을 적는다 — legal.md §1 · §2 */
function footer(context: Context, page: number, total: number) {
  write(context, COPY.credit, MARGIN, PAGE.height - 96, 22, 500, INK.secondary);
  write(context, COPY.site, MARGIN, PAGE.height - 60, 22, 500, INK.secondary);
  context.textAlign = 'right';
  context.font = `700 22px ${FONT}`;
  context.fillText(`${page} / ${total}`, PAGE.width - MARGIN, PAGE.height - 60);
}

const thumbnails = new Map<string, Promise<HTMLCanvasElement>>();
function thumbnailOf({ part, color }: Pick<PartCount, 'part' | 'color'>): Promise<HTMLCanvasElement> {
  const key = `${part} ${color}`;
  const known = thumbnails.get(key);
  if (known) return known;
  const made = loadImage(thumbnailUrl(part)).then((image) => tintImage(image, findColor(color)?.hex ?? '#ffffff'));
  thumbnails.set(key, made);
  made.catch(() => thumbnails.delete(key));
  return made;
}

/** 줄 하나에 쓰는 그림. 끼운 덩어리면 다 만든 모습을 그린다 */
async function pictureOfPart(count: PartCount, drawAssembly: (id: number) => HTMLCanvasElement) {
  const id = assemblyIdOf(count.part);
  return id === null ? thumbnailOf(count) : drawAssembly(id);
}

async function drawPartRow(context: Context, count: PartCount, y: number) {
  const picture = await thumbnailOf(count);
  context.drawImage(picture, MARGIN, y, THUMBNAIL, THUMBNAIL);
  const name = findBrickPart(count.part)?.name ?? count.part;
  write(context, name, MARGIN + THUMBNAIL + 24, y + 38, 28, 700);
  write(
    context,
    `${findColor(count.color)?.name ?? ''} · ${count.part}`,
    MARGIN + THUMBNAIL + 24,
    y + 76,
    24,
    500,
    INK.secondary,
  );
  context.textAlign = 'right';
  context.font = `800 36px ${FONT}`;
  context.fillText(`× ${count.count}`, PAGE.width - MARGIN, y + 56);
}

async function drawStepParts(
  context: Context,
  counts: readonly PartCount[],
  top: number,
  drawAssembly: (id: number) => HTMLCanvasElement,
) {
  const [size, gap] = [64, 20];
  for (const [index, count] of counts.slice(0, 12).entries()) {
    const x = MARGIN + 16 + index * (size + gap);
    context.drawImage(await pictureOfPart(count, drawAssembly), x, top, size, size);
    write(context, `×${count.count}`, x + 4, top + size + 28, 24, 800);
  }
}

/** 끼우는 덩어리의 윤곽과 화살표. offset 은 그림의 왼쪽 위가 종이의 어디인지다 */
export function drawOverlay(
  context: Context,
  { outlines, arrows }: Overlay,
  offset: Point,
  lineWidth: number,
  headSize: number,
) {
  const at = ([x, y]: Point): Point => [x + offset[0], y + offset[1]];
  context.save();
  context.strokeStyle = INK.arrow;
  context.fillStyle = INK.arrow;
  context.lineJoin = 'round';
  context.lineWidth = lineWidth;
  for (const outline of outlines) {
    context.beginPath();
    outline.map(at).forEach(([x, y], index) => (index === 0 ? context.moveTo(x, y) : context.lineTo(x, y)));
    context.closePath();
    context.stroke();
  }
  for (const arrow of arrows) {
    const [from, to] = [at(arrow.from), at(arrow.to)];
    const angle = Math.atan2(to[1] - from[1], to[0] - from[0]);
    const neck: Point = [to[0] - Math.cos(angle) * headSize, to[1] - Math.sin(angle) * headSize];
    context.beginPath();
    context.moveTo(from[0], from[1]);
    context.lineTo(neck[0], neck[1]);
    context.stroke();
    context.beginPath();
    context.moveTo(to[0], to[1]);
    context.lineTo(
      neck[0] + Math.cos(angle + Math.PI / 2) * headSize * 0.6,
      neck[1] + Math.sin(angle + Math.PI / 2) * headSize * 0.6,
    );
    context.lineTo(
      neck[0] + Math.cos(angle - Math.PI / 2) * headSize * 0.6,
      neck[1] + Math.sin(angle - Math.PI / 2) * headSize * 0.6,
    );
    context.closePath();
    context.fill();
  }
  context.restore();
}

/** 작은 창을 어디에 둘지. 왼쪽 위가 새 브릭을 가리면 오른쪽 위로 */
export function calloutSide(
  freshBox: RenderedPicture['freshBox'],
  callout: { width: number; height: number },
  picture: { width: number; height: number },
  inset: number,
): 'left' | 'right' | 'below' {
  if (!freshBox) return 'left';
  const covers = (left: number) =>
    freshBox.left < left + callout.width &&
    freshBox.right > left &&
    freshBox.top < inset + callout.height &&
    freshBox.bottom > inset;
  if (!covers(inset)) return 'left';
  if (!covers(picture.width - inset - callout.width)) return 'right';
  return 'below';
}

const calloutSize = (steps: number, scale: number) => ({
  width: (CALLOUT.padding * 2 + steps * CALLOUT.width + (steps - 1) * CALLOUT.gap) * scale,
  height: (CALLOUT.padding * 2 + CALLOUT.height) * scale,
});

function drawCallouts(context: Context, step: StepPage, rendered: RenderedPicture, top: number, render: RenderPicture) {
  const scale = STEP_PICTURE.width / WINDOW_PICTURE_WIDTH;
  let shiftY = 0;
  for (const callout of step.callouts) {
    const size = calloutSize(callout.steps.length, scale);
    // 종이에는 그림 아래 빈자리가 없어서 양쪽 다 가리면 오른쪽에 둔다
    const side = calloutSide(rendered.freshBox, size, STEP_PICTURE, 16 + shiftY);
    const left = side === 'left' ? MARGIN + 16 : PAGE.width - MARGIN - 16 - size.width;
    const boxTop = top + 16 + shiftY;
    context.fillStyle = '#ffffff';
    context.strokeStyle = INK.line;
    context.lineWidth = 2 * scale;
    context.beginPath();
    context.roundRect(left, boxTop, size.width, size.height, 12 * scale);
    context.fill();
    context.stroke();
    callout.steps.forEach((picture, index) => {
      const [width, height] = [CALLOUT.width * scale, CALLOUT.height * scale];
      const x = left + (CALLOUT.padding + index * (CALLOUT.width + CALLOUT.gap)) * scale;
      const y = boxTop + CALLOUT.padding * scale;
      const mini = render(picture, 'step', Math.round(width), Math.round(height));
      context.drawImage(mini.canvas, x, y, width, height);
      drawOverlay(context, mini.overlay, [x, y], 3, 12);
      write(context, `${index + 1}`, x + 8, y + 32, 28, 800, INK.primary, NUMBER_FONT);
    });
    context.textAlign = 'right';
    context.font = `700 26px ${NUMBER_FONT}`;
    context.fillStyle = INK.primary;
    context.fillText(`×${callout.count}`, left + size.width - 16, boxTop + size.height - 16);
    shiftY += size.height + 12;
  }
}

/**
 * 단계를 쪽에 나눠 담는다. 두 칸까지 담고, 만드는 것이 바뀌면 새 쪽을 연다.
 * 본체에서 단계가 하나뿐인 곳(벽 하나 끼우기)끼리는 한 쪽에 같이 담는다. 그렇지 않으면 쪽마다 반이 빈다
 */
export function packSteps(steps: readonly StepPage[]): StepPage[][] {
  const stepsPerThing = new Map<string, number>();
  for (const { section, thing } of steps) {
    const key = `${section}|${thing}`;
    stepsPerThing.set(key, (stepsPerThing.get(key) ?? 0) + 1);
  }
  const isLone = (step: StepPage) => step.assembly === null && stepsPerThing.get(`${step.section}|${step.thing}`) === 1;
  const sheets: StepPage[][] = [];
  for (const step of steps) {
    const sheet = sheets.at(-1);
    const first = sheet?.[0];
    const isSameSection = first?.section === step.section;
    const isSameThing = first?.thing === step.thing || (first !== undefined && isLone(first) && isLone(step));
    if (sheet && sheet.length < 2 && isSameSection && isSameThing) sheet.push(step);
    else sheets.push([step]);
  }
  return sheets;
}

export interface PageProgress {
  done: number;
  total: number;
}

interface DrawOptions {
  plan: InstructionPlan;
  /** null 이면 전체 */
  section: number | null;
  render: RenderPicture;
  partsOf: (step: StepPage) => PartCount[];
  onPage: (page: HTMLCanvasElement, progress: PageProgress) => Promise<void>;
  isCancelled: () => boolean;
}

type Sheet =
  | { kind: 'cover'; page: CoverPage }
  | { kind: 'parts'; section: number; rows: PartCount[]; isFirst: boolean }
  | { kind: 'steps'; steps: StepPage[] };

function sheetsOf(plan: InstructionPlan, section: number | null): Sheet[] {
  const chosen = plan.pages.filter((page) => section === null || page.section === section);
  const sheets: Sheet[] = [];
  let pending: StepPage[] = [];
  const flush = () => {
    sheets.push(...packSteps(pending).map((steps): Sheet => ({ kind: 'steps', steps })));
    pending = [];
  };
  for (const page of chosen) {
    if (page.kind === 'step') {
      pending.push(page);
      continue;
    }
    flush();
    if (page.kind === 'cover') {
      sheets.push({ kind: 'cover', page });
      continue;
    }
    const parts = plan.sections[page.section]?.parts ?? [];
    for (let start = 0; start < parts.length; start += ROWS_PER_PAGE) {
      sheets.push({
        kind: 'parts',
        section: page.section,
        rows: parts.slice(start, start + ROWS_PER_PAGE),
        isFirst: start === 0,
      });
    }
  }
  flush();
  return sheets;
}

/**
 * 섹션마다 표지, 부품표, 단계 순서다. 장마다 그려서 넘겨준다. isCancelled 가 true 가 되면 멈춘다
 */
export async function drawPages({
  plan,
  section,
  render,
  partsOf,
  onPage,
  isCancelled,
}: DrawOptions): Promise<boolean> {
  const sheets = sheetsOf(plan, section);
  const total = sheets.length;
  const assemblyPictures = new Map<number, HTMLCanvasElement>();
  const drawAssembly = (id: number) => {
    const known = assemblyPictures.get(id);
    if (known) return known;
    const count = plan.orders.get(id)?.length ?? 0;
    const made = render({ sceneId: id, count, freshFrom: count }, 'finished', 128, 128).canvas;
    assemblyPictures.set(id, made);
    return made;
  };
  let done = 0;

  for (const sheet of sheets) {
    const { canvas, context } = newPage();
    if (sheet.kind === 'cover') {
      const summary = plan.sections[sheet.page.section];
      write(context, summary?.name ?? '', MARGIN, 120 + 72, 72, 800);
      write(
        context,
        `브릭 ${(summary?.brickCount ?? 0).toLocaleString('ko-KR')}개`,
        MARGIN,
        192 + 24 + 40,
        40,
        700,
        INK.secondary,
        NUMBER_FONT,
      );
      context.drawImage(render(sheet.page.picture, 'cover', CONTENT_WIDTH, 1100).canvas, MARGIN, 256 + 64);
    } else if (sheet.kind === 'parts') {
      const summary = plan.sections[sheet.section];
      const title = sheet.isFirst ? `${summary?.name ?? ''}에 쓰는 부품` : '부품표 (이어서)';
      write(context, title, MARGIN, 150, 48, 800);
      if (sheet.isFirst)
        write(
          context,
          `모두 ${(summary?.brickCount ?? 0).toLocaleString('ko-KR')}개`,
          MARGIN,
          200,
          28,
          500,
          INK.secondary,
        );
      for (const [index, count] of sheet.rows.entries()) await drawPartRow(context, count, 240 + index * ROW_HEIGHT);
    } else {
      await drawStepSheet(context, sheet.steps, render, partsOf, drawAssembly);
    }
    footer(context, done + 1, total);
    done += 1;
    await onPage(canvas, { done, total });
    if (isCancelled()) return false;
  }
  return true;
}

async function drawStepSheet(
  context: Context,
  steps: readonly StepPage[],
  render: RenderPicture,
  partsOf: (step: StepPage) => PartCount[],
  drawAssembly: (id: number) => HTMLCanvasElement,
) {
  const assembly = steps[0]?.assembly ?? null;
  const shift = assembly ? ASSEMBLY_HEADER : 0;
  const slotHeight = assembly ? ASSEMBLY_SLOT_HEIGHT : SLOT_HEIGHT;
  if (assembly) {
    write(context, assembly.name, MARGIN, 80 + 40, 40, 800);
    context.font = `800 40px ${FONT}`;
    const nameWidth = context.measureText(assembly.name).width;
    write(context, `×${assembly.count}`, MARGIN + nameWidth + 16, 120, 40, 800, INK.primary, NUMBER_FONT);
    // 실제 설명서가 덩어리를 바탕 상자로 가르는 것과 같은 뜻이다. 우리 모양으로 선만 쓴다
    context.strokeStyle = INK.assembly;
    context.lineWidth = 4;
    context.beginPath();
    context.roundRect(
      MARGIN - 24,
      MARGIN + shift - 20,
      CONTENT_WIDTH + 48,
      slotHeight * (steps.length - 1) + 84 + STEP_PICTURE.height + 40,
      24,
    );
    context.stroke();
  }
  for (const [half, step] of steps.entries()) {
    const top = MARGIN + shift + half * slotHeight;
    const rendered = render(
      step.picture,
      step.number === 0 ? 'finished' : 'step',
      STEP_PICTURE.width,
      STEP_PICTURE.height,
    );
    const parts = partsOf(step);
    const label = step.number === 0 ? COPY.finished : `${step.number}`;
    write(
      context,
      label,
      MARGIN,
      top + 60,
      step.number === 0 ? 40 : 64,
      800,
      INK.primary,
      step.number === 0 ? FONT : NUMBER_FONT,
    );
    if (step.number > 0) {
      const count = parts.reduce((sum, { count: own }) => sum + own, 0);
      write(
        context,
        `브릭 ${count}개${rendered.isTurned ? ` · ${COPY.turned}` : ''}`,
        MARGIN + 110,
        top + 52,
        28,
        500,
        INK.secondary,
      );
    }
    context.fillStyle = INK.card;
    context.beginPath();
    context.roundRect(MARGIN, top + 84, STEP_PICTURE.width, STEP_PICTURE.height, 24);
    context.fill();
    context.drawImage(rendered.canvas, MARGIN, top + 84);
    drawOverlay(context, rendered.overlay, [MARGIN, top + 84], 6, 24);
    drawCallouts(context, step, rendered, top + 84, render);
    if (step.number > 0) await drawStepParts(context, parts, top + 84 + STEP_PICTURE.height - 96, drawAssembly);
  }
}

/** 쓰는 글자의 조각만 받는 글꼴이다. 쪽에 나올 글자를 모두 먼저 받아야 다른 글꼴이 섞이지 않는다 */
export async function loadPageFonts(plan: InstructionPlan) {
  const names = plan.pages.flatMap((page) =>
    page.kind === 'step' ? [page.assembly?.name ?? '', ...page.callouts.map(({ name }) => name)] : [],
  );
  const text = [
    ...Object.values(COPY),
    '설명서 브릭 개 단계 부품표 (이어서) 모두 에 쓰는 부품 × 0123456789 / ·',
    ...plan.sections.map(({ name }) => name),
    ...new Set(names),
    ...plan.sections.flatMap(({ parts }) =>
      parts.map(({ part, color }) => `${findBrickPart(part)?.name ?? ''} ${findColor(color)?.name ?? ''}`),
    ),
  ].join('');
  // 글꼴을 못 받아도 설명서는 만든다. 기기의 글꼴로 나온다
  await Promise.allSettled([500, 700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`, text)));
}
