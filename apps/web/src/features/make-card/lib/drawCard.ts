import {
  colorName,
  drawingSteps,
  drawTorso,
  FIGURE_COLORS,
  FIGURE_FONT,
  FIGURE_SHAPE,
  findPart,
  PAD_HEIGHT,
  PAD_WIDTH,
  PART_SLOTS,
  SKIN_COLORS,
  type DesignState,
  type PartSlot,
} from '@/entities/figure';

interface CardContent {
  design: DesignState;
  figure: HTMLCanvasElement;
}

const CARD_WIDTH = 1080;
const CARD_HEIGHT = 1500;
const MARGIN = 60;
const CONTENT_WIDTH = CARD_WIDTH - MARGIN * 2;
/** 카드는 사진으로 남는다. 다크 모드에서도 늘 흰 종이라 토큰을 쓰지 않는다 */
const INK = { primary: '#191f28', secondary: '#4e5968', card: '#f2f4f6', step: '#1a7f45', line: '#e5e8eb' } as const;

const STEPS_TOP = 786;
const STEP_GAP = 16;
const STEP_MAX_WIDTH = 220;
const PICKS_TOP = 1078;
const PICK_GAP = 12;
/** 한 줄이면 크게, 넘치면 두 줄로 작게 그린다 */
const PICK_LAYOUTS = {
  single: { columns: 6, height: 224, picture: 120, label: 24, hasValue: true },
  double: { columns: 7, height: 112, picture: 72, label: 18, hasValue: false },
} as const;
const SLOT_LABELS = {
  head: '머리',
  extra: '장식',
  skull: '얼굴',
  neck: '목과 등',
  arms: '팔',
  hips: '허리',
  legs: '다리',
  feet: '신발',
  hand: '손',
  beside: '옆에',
} as const satisfies Record<PartSlot, string>;

const COPY = {
  greeting: '오늘 만든 내 피겨',
  steps: '따라 그리는 순서',
  difference: '실제 부품과 색이나 모양이 다를 수 있어요',
  credit: '부품 모양: LDraw.org (CC BY 4.0), 고쳐 씀',
  site: 'BrickBell · LEGO Group 과 관계없는 팬 사이트',
} as const;

type Context = CanvasRenderingContext2D;

interface TextStyle {
  size: number;
  weight: 500 | 800;
  color?: string;
  align?: CanvasTextAlign;
  maxWidth?: number;
}

function write(context: Context, text: string, x: number, y: number, style: TextStyle) {
  const { size, weight, color = INK.primary, align = 'left', maxWidth } = style;
  context.font = `${weight} ${size}px ${FIGURE_FONT}`;
  context.fillStyle = color;
  context.textAlign = align;
  context.textBaseline = 'alphabetic';
  context.fillText(text, x, y, maxWidth);
}

function loadImage(source: string): Promise<HTMLImageElement> {
  const image = new Image();
  image.fetchPriority = 'high';
  image.src = source;
  return image.decode().then(() => image);
}

/** 밝기만 있는 작은 그림에 고른 색을 입힌다 */
function tint(image: HTMLImageElement, color: string): HTMLCanvasElement {
  const canvas = Object.assign(document.createElement('canvas'), {
    width: image.naturalWidth,
    height: image.naturalHeight,
  });
  const context = canvas.getContext('2d');
  if (!context) return canvas;
  context.drawImage(image, 0, 0);
  context.globalCompositeOperation = 'multiply';
  context.fillStyle = color;
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.globalCompositeOperation = 'destination-in';
  context.drawImage(image, 0, 0);
  return canvas;
}

function drawSteps(context: Context, { operations }: DesignState) {
  const steps = drawingSteps(operations);
  const columnWidth = CONTENT_WIDTH / steps.length;
  const width = Math.min(columnWidth - STEP_GAP, STEP_MAX_WIDTH);
  const height = (width * PAD_HEIGHT) / PAD_WIDTH;

  write(context, COPY.steps, MARGIN, STEPS_TOP, { size: 40, weight: 800 });
  steps.forEach(({ label, operationCount }, index) => {
    const [x, y] = [MARGIN + index * columnWidth, STEPS_TOP + 32];
    context.save();
    context.translate(x, y);
    context.scale(width / PAD_WIDTH, width / PAD_WIDTH);
    drawTorso(context, operations.slice(0, operationCount));
    context.restore();

    context.fillStyle = INK.step;
    context.beginPath();
    context.arc(x + 20, y + 16, 22, 0, Math.PI * 2);
    context.fill();
    write(context, `${index + 1}`, x + 20, y + 25, { size: 26, weight: 800, color: '#ffffff', align: 'center' });
    write(context, label, x + width / 2, y + height + 34, {
      size: 24,
      weight: 500,
      color: INK.secondary,
      align: 'center',
      maxWidth: width,
    });
  });
}

type DrawPicture = (centerX: number, centerY: number, size: number) => void;

interface PickCell {
  label: string;
  value: string;
  draw: DrawPicture | null;
}

function dot(context: Context, color: string): DrawPicture {
  return (x, y, size) => {
    context.fillStyle = color;
    context.strokeStyle = INK.line;
    context.lineWidth = 3;
    context.beginPath();
    context.arc(x, y, size / 3, 0, Math.PI * 2);
    context.fill();
    context.stroke();
  };
}

async function partCell(context: Context, { picks }: DesignState, slot: PartSlot): Promise<PickCell[]> {
  const part = findPart(picks.parts[slot]);
  if (!part) return [];
  const color = picks.colors[part.kind];
  const label = SLOT_LABELS[slot];
  if (!part.thumbnail) return [{ label, value: part.name, draw: dot(context, color) }];
  const picture = tint(await loadImage(part.thumbnail), color);
  return [
    {
      label,
      value: colorName(color),
      draw: (x, y, size) => context.drawImage(picture, x - size / 2, y - size / 2, size, size),
    },
  ];
}

async function drawPicks(context: Context, design: DesignState) {
  const { picks } = design;
  const parts = await Promise.all(PART_SLOTS.map((slot) => partCell(context, design, slot)));
  const cells: PickCell[] = [
    { label: '피부', value: colorName(picks.skin), draw: dot(context, picks.skin) },
    ...(picks.parts.skull ? [] : [{ label: '표정', value: picks.face.replace(' 얼굴', ''), draw: null }]),
    ...(picks.parts.legs
      ? []
      : [{ label: '다리', value: colorName(picks.colors.legs), draw: dot(context, picks.colors.legs) }]),
    ...parts.flat(),
  ];

  const layout = cells.length <= PICK_LAYOUTS.single.columns ? PICK_LAYOUTS.single : PICK_LAYOUTS.double;
  const width = (CONTENT_WIDTH - PICK_GAP * (layout.columns - 1)) / layout.columns;
  cells.forEach(({ label, value, draw }, index) => {
    const x = MARGIN + (index % layout.columns) * (width + PICK_GAP);
    const y = PICKS_TOP + Math.floor(index / layout.columns) * (layout.height + PICK_GAP);
    const center = x + width / 2;
    context.fillStyle = INK.card;
    context.beginPath();
    context.roundRect(x, y, width, layout.height, 20);
    context.fill();
    write(context, label, center, y + layout.label + 8, {
      size: layout.label,
      weight: 500,
      color: INK.secondary,
      align: 'center',
    });
    draw?.(center, y + layout.label + 12 + layout.picture / 2 + (layout.hasValue ? 12 : 0), layout.picture);
    if (!layout.hasValue && draw) return;
    const valueY = draw ? y + layout.height - 20 : y + layout.height / 2 + 20;
    write(context, value, center, valueY, { size: 26, weight: 800, align: 'center', maxWidth: width - 16 });
  });
}

/** 글꼴은 쓰는 글자의 조각만 받는다. 카드에 나올 수 있는 글자를 모두 먼저 받아야 다른 글꼴이 섞이지 않는다 */
async function loadFonts({ operations, theme, picks }: DesignState) {
  const text = [
    theme,
    ...operations.map((operation) => (operation.type === 'word' ? operation.word : '')),
    ...drawingSteps(operations).map(({ label }) => label),
    ...Object.values(COPY),
    ...Object.values(SLOT_LABELS),
    ...[...FIGURE_COLORS, ...SKIN_COLORS].map(({ name }) => name),
    ...Object.values(picks.parts).map((id) => findPart(id)?.name ?? ''),
    picks.face,
    '피부 표정 없음 0123456789',
  ].join('');
  // 글꼴을 못 받아도 카드는 만든다. 기기의 글꼴로 나온다
  await Promise.allSettled([500, 800].map((weight) => document.fonts.load(`${weight} 40px ${FIGURE_FONT}`, text)));
}

export async function drawCard({ design, figure }: CardContent): Promise<Blob> {
  const canvas = Object.assign(document.createElement('canvas'), { width: CARD_WIDTH, height: CARD_HEIGHT });
  const context = canvas.getContext('2d');
  if (!context) throw new Error('카드를 그릴 캔버스를 만들지 못했다');
  await loadFonts(design);

  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
  write(context, COPY.greeting, MARGIN, 84, { size: 34, weight: 500, color: INK.secondary });
  write(context, design.theme, MARGIN, 156, { size: 60, weight: 800, maxWidth: CONTENT_WIDTH });

  context.save();
  context.translate(50, 220);
  context.scale(0.66, 0.66);
  drawTorso(context, design.operations);
  context.restore();
  context.drawImage(figure, 600, 180, 480, (480 * figure.height) / figure.width);

  drawSteps(context, design);
  await drawPicks(context, design);

  const footer = { size: 24, weight: 500, color: INK.secondary, maxWidth: CONTENT_WIDTH } as const;
  write(context, COPY.difference, MARGIN, 1340, footer);
  if (FIGURE_SHAPE === 'minifigure') {
    write(context, COPY.credit, MARGIN, 1382, footer);
  }
  write(context, COPY.site, MARGIN, 1424, footer);

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('카드 사진을 만들지 못했다'))), 'image/png'),
  );
}
