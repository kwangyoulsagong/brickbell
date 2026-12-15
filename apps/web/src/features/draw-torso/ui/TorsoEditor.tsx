'use client';

import { cn } from 'design-system';
import { useRef, useState } from 'react';
import {
  FIGURE_COLORS,
  PAD_WIDTH,
  PAPER_COLOR,
  STICKER_NAMES,
  type DesignStore,
  type FigureOperation,
  type PadPoint,
  type StickerName,
  type StrokeOperation,
  type TorsoSheet,
} from '@/entities/figure';
import { ColorSwatches, Icon, IconButton } from '@/shared/ui';
import { DEFAULT_BRUSH_WIDTH, DRAWING_TOOLS, TOOL_LABELS, type DrawingTool } from '../model/tools';
import { BrushOptions, StickerOptions, TOOL_HINTS, WordOptions } from './ToolOptions';
import { TorsoPad } from './TorsoPad';

interface TorsoEditorProps {
  store: DesignStore;
  sheet: TorsoSheet;
  operations: readonly FigureOperation[];
  onMessage: (message: string) => void;
}

const STICKER_SIZE = 150;
/** 이보다 조금 움직인 점은 버린다. 선 모양은 그대로이고 저장은 작아진다 */
const SHORTEST_MOVE = 5.5;
/** 글자나 스티커를 자리를 정하지 않고 여러 번 넣으면 위, 가운데, 아래 순서로 놓인다 */
const ROWS = [250, 390, 520] as const;
const LONG_WORD = 5;
const FULL_MESSAGE = '더 그리려면 되돌리거나 지워 주세요';

export function TorsoEditor({ store, sheet, operations, onMessage }: TorsoEditorProps) {
  const [tool, setTool] = useState<DrawingTool>('brush');
  const [color, setColor] = useState(FIGURE_COLORS[2]?.value ?? '');
  const [width, setWidth] = useState<number>(DEFAULT_BRUSH_WIDTH);
  const [isMirrored, setIsMirrored] = useState(false);
  const [sticker, setSticker] = useState<StickerName>(STICKER_NAMES[0] ?? '하트');
  const [isDrawing, setIsDrawing] = useState(false);
  const draftRef = useRef<StrokeOperation | null>(null);

  const add = (operation: FigureOperation) => {
    const isAdded = store.addOperation(operation);
    onMessage(isAdded ? '' : FULL_MESSAGE);
    return isAdded;
  };

  const startDrawing = (point: PadPoint) => {
    if (tool === 'letter') return;
    if (tool === 'sticker') {
      add({ type: 'sticker', color, size: STICKER_SIZE, isMirrored, sticker, at: point });
      return;
    }
    const strokeColor = tool === 'eraser' ? PAPER_COLOR : color;
    draftRef.current = { type: 'stroke', color: strokeColor, width, isMirrored, points: [point] };
    setIsDrawing(true);
    sheet.setDraft(draftRef.current);
  };
  const continueDrawing = (point: PadPoint) => {
    const draft = draftRef.current;
    const last = draft?.points.at(-1);
    if (!draft || !last || Math.hypot(point[0] - last[0], point[1] - last[1]) < SHORTEST_MOVE) return;
    draft.points.push(point);
    sheet.setDraft(draft);
  };
  const finishDrawing = () => {
    const draft = draftRef.current;
    if (!draft) return;
    draftRef.current = null;
    setIsDrawing(false);
    sheet.setDraft(null);
    add(draft);
  };

  const nextRow = (type: FigureOperation['type']) =>
    ROWS[operations.filter((operation) => operation.type === type).length % ROWS.length] ?? ROWS[0];
  const addSticker = () => {
    add({ type: 'sticker', color, size: STICKER_SIZE, isMirrored, sticker, at: [PAD_WIDTH / 2, nextRow('sticker')] });
  };
  const addWord = (word: string) => {
    if (!word) return false;
    return add({
      type: 'word',
      color,
      size: word.length > LONG_WORD ? 100 : 130,
      word,
      at: [PAD_WIDTH / 2, nextRow('word')],
    });
  };

  const isEmpty = operations.length === 0;
  const hasHint = !isDrawing && (isEmpty || tool === 'letter') && !(tool === 'letter' && !isEmpty);

  return (
    <div className="flex flex-col gap-3">
      {/* 색은 그리는 칸 바로 옆에 둔다. 눈과 손이 멀리 가지 않는다 */}
      <div className="flex flex-col gap-2 md:flex-row md:items-center md:gap-4">
        <div className="relative min-w-0 flex-1">
          <TorsoPad
            sheet={sheet}
            label={
              tool === 'sticker' ? `${sticker} 스티커를 놓는 칸. Enter 를 누르면 가운데에 붙어요` : '상체를 그리는 칸'
            }
            onEnter={tool === 'sticker' ? addSticker : undefined}
            onStart={startDrawing}
            onMove={continueDrawing}
            onEnd={finishDrawing}
          />
          {/* 종이는 다크 모드에서도 희다. 글자색도 바뀌지 않게 text-tertiary 의 밝은 값으로 고정한다 */}
          {hasHint ? (
            <p className="pointer-events-none absolute inset-0 grid place-items-center text-[#646f7c]">
              <span className="bg-surface-photo px-2">{TOOL_HINTS[tool]}</span>
            </p>
          ) : null}
        </div>
        <ColorSwatches
          colors={FIGURE_COLORS}
          label="그리는 색"
          value={tool === 'eraser' ? '' : color}
          onChange={(next) => {
            setColor(next);
            // 지우개를 든 채 색을 고르면 그리고 싶다는 뜻이다
            if (tool === 'eraser') setTool('brush');
          }}
          className="md:grid md:grid-cols-2 md:gap-x-2 md:gap-y-1.5 md:overflow-visible"
        />
      </div>

      <div className="flex gap-2">
        <div role="group" aria-label="그리는 도구" className="bg-default flex min-w-0 flex-1 rounded-md p-1">
          {DRAWING_TOOLS.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={option === tool}
              onClick={() => setTool(option)}
              className={cn(
                'text-13 md:text-14 outline-focus flex h-11 min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-sm font-bold whitespace-nowrap focus-visible:outline-3',
                option === tool ? 'bg-action-primary text-inverse' : 'text-secondary hover:text-primary',
              )}
            >
              <Icon name={option} className="hidden size-5 shrink-0 md:block" />
              {TOOL_LABELS[option]}
            </button>
          ))}
        </div>
      </div>

      <div className="flex min-h-14 items-center gap-2">
        <div className="-m-1 min-w-0 flex-1">
          {tool === 'brush' || tool === 'eraser' ? <BrushOptions width={width} onChange={setWidth} /> : null}
          {tool === 'sticker' ? <StickerOptions sticker={sticker} onChange={setSticker} /> : null}
          {tool === 'letter' ? <WordOptions onAdd={addWord} /> : null}
        </div>
        {tool === 'letter' ? null : (
          <IconButton
            icon="mirror"
            label="양쪽 같이"
            aria-pressed={isMirrored}
            onClick={() => setIsMirrored(!isMirrored)}
            className={isMirrored ? 'bg-action-primary text-inverse' : ''}
          />
        )}
        <IconButton icon="trash" label="그림 모두 지우기" isDisabled={isEmpty} onClick={store.clearOperations} />
      </div>
    </div>
  );
}
