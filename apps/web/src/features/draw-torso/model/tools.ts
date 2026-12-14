export const DRAWING_TOOLS = ['brush', 'eraser', 'sticker', 'letter'] as const;
export type DrawingTool = (typeof DRAWING_TOOLS)[number];

export const TOOL_LABELS = {
  brush: '붓',
  eraser: '지우개',
  sticker: '스티커',
  letter: '글자',
} as const satisfies Record<DrawingTool, string>;

export const BRUSHES = [
  { name: '가늘게', width: 10 },
  { name: '보통', width: 26 },
  { name: '굵게', width: 60 },
] as const;
export const DEFAULT_BRUSH_WIDTH = BRUSHES[1].width;
