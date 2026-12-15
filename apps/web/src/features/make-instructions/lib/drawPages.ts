import { findBrickPart, findColor, thumbnailUrl, type PartCount } from '@/entities/brick';
import { loadImage, tintImage } from '@/shared/lib';
import type { Instructions } from '../model/instructions';

/** 150dpi 의 A4 */
export const PAGE = { width: 1240, height: 1754 } as const;
const MARGIN = 90;
const CONTENT_WIDTH = PAGE.width - MARGIN * 2;
const FONT = '"Pretendard Variable", Pretendard, "Apple SD Gothic Neo", sans-serif';
/** 종이에 찍히니 다크 모드와 상관없이 흰 종이에 검은 글자다 */
const INK = { primary: '#191f28', secondary: '#4e5968', card: '#f2f4f6', line: '#e5e8eb' } as const;
const STEP_PICTURE = { width: CONTENT_WIDTH, height: 620 } as const;
const ROWS_PER_PAGE = 13;
const ROW_HEIGHT = 108;
const THUMBNAIL = 84;

export const COPY = {
  credit: '부품 모양: LDraw.org (CC BY 4.0), 고쳐 씀',
  site: 'BrickBell · LEGO Group 과 관계없는 팬 사이트',
  turned: '돌려서 보세요',
} as const;

type Context = CanvasRenderingContext2D;
export type DrawPicture = (stepIndex: number | null, width: number, height: number) => HTMLCanvasElement;

function write(
  context: Context,
  text: string,
  x: number,
  y: number,
  size: number,
  weight = 500,
  color: string = INK.primary,
) {
  context.font = `${weight} ${size}px ${FONT}`;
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
function thumbnailOf({ part, color }: PartCount): Promise<HTMLCanvasElement> {
  const key = `${part} ${color}`;
  const known = thumbnails.get(key);
  if (known) return known;
  const made = loadImage(thumbnailUrl(part)).then((image) => tintImage(image, findColor(color)?.hex ?? '#ffffff'));
  thumbnails.set(key, made);
  made.catch(() => thumbnails.delete(key));
  return made;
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

async function drawStepPart(context: Context, counts: readonly PartCount[], top: number) {
  const [size, gap] = [64, 20];
  for (const [index, count] of counts.slice(0, 12).entries()) {
    const x = MARGIN + 16 + index * (size + gap);
    context.drawImage(await thumbnailOf(count), x, top, size, size);
    write(context, `×${count.count}`, x + 4, top + size + 28, 24, 800);
  }
}

export interface PageProgress {
  done: number;
  total: number;
}

/**
 * 첫 장은 완성한 모습과 개수, 그다음 한 장에 두 단계씩, 마지막에 부품표다.
 * 장마다 그려서 넘겨준다. isCancelled 가 true 가 되면 멈춘다.
 */
export async function drawPages(
  instructions: Instructions,
  drawPicture: DrawPicture,
  onPage: (page: HTMLCanvasElement, progress: PageProgress) => Promise<void>,
  isCancelled: () => boolean,
): Promise<boolean> {
  const { steps, parts, brickCount } = instructions;
  const stepPages = Math.ceil(steps.length / 2);
  const partPages = Math.ceil(parts.length / ROWS_PER_PAGE);
  const total = 1 + stepPages + partPages;
  let done = 0;
  const finish = async (canvas: HTMLCanvasElement) => {
    footer(canvas.getContext('2d') as Context, done + 1, total);
    done += 1;
    await onPage(canvas, { done, total });
    return !isCancelled();
  };

  const cover = newPage();
  write(cover.context, '설명서', MARGIN, 170, 72, 800);
  write(
    cover.context,
    `브릭 ${brickCount.toLocaleString('ko-KR')}개 · ${steps.length}단계`,
    MARGIN,
    240,
    34,
    500,
    INK.secondary,
  );
  cover.context.drawImage(drawPicture(null, CONTENT_WIDTH, 1100), MARGIN, 320);
  if (!(await finish(cover.canvas))) return false;

  for (let page = 0; page < stepPages; page++) {
    const { canvas, context } = newPage();
    for (const half of [0, 1]) {
      const index = page * 2 + half;
      const step = steps[index];
      if (!step) break;
      const top = MARGIN + half * 800;
      write(context, `${index + 1}`, MARGIN, top + 60, 64, 800);
      write(
        context,
        `브릭 ${step.bricks.length}개${step.isTurned ? ` · ${COPY.turned}` : ''}`,
        MARGIN + 110,
        top + 52,
        28,
        500,
        INK.secondary,
      );
      context.fillStyle = INK.card;
      context.beginPath();
      context.roundRect(MARGIN, top + 84, STEP_PICTURE.width, STEP_PICTURE.height, 24);
      context.fill();
      context.drawImage(drawPicture(index, STEP_PICTURE.width, STEP_PICTURE.height), MARGIN, top + 84);
      await drawStepPart(context, step.parts, top + 84 + STEP_PICTURE.height - 96);
    }
    if (!(await finish(canvas))) return false;
  }

  for (let page = 0; page < partPages; page++) {
    const { canvas, context } = newPage();
    write(context, page === 0 ? '부품표' : '부품표 (이어서)', MARGIN, 150, 48, 800);
    if (page === 0) write(context, `모두 ${brickCount.toLocaleString('ko-KR')}개`, MARGIN, 200, 28, 500, INK.secondary);
    const rows = parts.slice(page * ROWS_PER_PAGE, (page + 1) * ROWS_PER_PAGE);
    for (const [index, count] of rows.entries()) await drawPartRow(context, count, 240 + index * ROW_HEIGHT);
    if (!(await finish(canvas))) return false;
  }
  return true;
}

/** 쓰는 글자의 조각만 받는 글꼴이다. 쪽에 나올 글자를 모두 먼저 받아야 다른 글꼴이 섞이지 않는다 */
export async function loadPageFonts(instructions: Instructions) {
  const text = [
    ...Object.values(COPY),
    '설명서 브릭 개 단계 부품표 (이어서) 모두 × 0123456789 / ·',
    ...instructions.parts.map(
      ({ part, color }) => `${findBrickPart(part)?.name ?? ''} ${findColor(color)?.name ?? ''}`,
    ),
  ].join('');
  // 글꼴을 못 받아도 설명서는 만든다. 기기의 글꼴로 나온다
  await Promise.allSettled([500, 700, 800].map((weight) => document.fonts.load(`${weight} 40px ${FONT}`, text)));
}
