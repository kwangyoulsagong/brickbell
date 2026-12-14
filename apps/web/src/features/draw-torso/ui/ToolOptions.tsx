import { Button, cn } from 'design-system';
import { useState, type FormEvent } from 'react';
import { STICKER_NAMES, STICKERS, WORD_LENGTH_LIMIT, type StickerName } from '@/entities/figure';
import { BRUSHES, type DrawingTool } from '../model/tools';

const SELECTED = 'shadow-[0_0_0_3px_var(--bb-border-focus)]';
const TILE =
  'bg-default text-primary outline-focus grid size-12 shrink-0 cursor-pointer place-items-center rounded-md focus-visible:outline-3';

interface BrushOptionsProps {
  width: number;
  onChange: (width: number) => void;
}

/** 굵기는 말보다 점의 크기가 빨리 읽힌다 */
export function BrushOptions({ width, onChange }: BrushOptionsProps) {
  return (
    <div role="group" aria-label="굵기" className="flex gap-2 p-1">
      {BRUSHES.map((brush) => (
        <button
          key={brush.name}
          type="button"
          aria-label={brush.name}
          aria-pressed={brush.width === width}
          onClick={() => onChange(brush.width)}
          className={cn(TILE, brush.width === width ? SELECTED : '')}
        >
          <span className="rounded-full bg-current" style={{ width: brush.width / 2, height: brush.width / 2 }} />
        </button>
      ))}
    </div>
  );
}

interface StickerOptionsProps {
  sticker: StickerName;
  onChange: (sticker: StickerName) => void;
}

export function StickerOptions({ sticker, onChange }: StickerOptionsProps) {
  return (
    <div role="group" aria-label="스티커" className="flex [scrollbar-width:none] gap-2 overflow-x-auto p-1">
      {STICKER_NAMES.map((name) => (
        <button
          key={name}
          type="button"
          aria-label={`${name} 스티커`}
          aria-pressed={name === sticker}
          onClick={() => onChange(name)}
          className={cn(TILE, name === sticker ? SELECTED : '')}
        >
          <svg viewBox="0 0 100 100" className="size-[30px]" aria-hidden="true">
            <path d={STICKERS[name]} fill="currentColor" fillRule="evenodd" />
          </svg>
        </button>
      ))}
    </div>
  );
}

interface WordOptionsProps {
  /** 넣었으면 true. 넣은 글자는 칸에서 지운다 */
  onAdd: (word: string) => boolean;
}

export function WordOptions({ onAdd }: WordOptionsProps) {
  const [word, setWord] = useState('');
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (onAdd(word.trim())) setWord('');
  };

  return (
    <form onSubmit={submit} className="flex gap-2 p-1">
      <input
        value={word}
        onChange={(event) => setWord(event.target.value)}
        maxLength={WORD_LENGTH_LIMIT}
        placeholder="이름이나 짧은 글"
        aria-label="넣을 글자"
        className="bg-default border-default text-16 placeholder:text-tertiary outline-focus h-12 min-w-0 flex-1 rounded-md border px-3 focus-visible:outline-3"
      />
      <Button type="submit" size="lg" isDisabled={!word.trim()}>
        넣기
      </Button>
    </form>
  );
}

export const TOOL_HINTS = {
  brush: '여기에 그려 보세요',
  eraser: '지울 곳을 문질러 보세요',
  sticker: '붙일 자리를 눌러 보세요',
  letter: '아래에 글자를 적어 보세요',
} as const satisfies Record<DrawingTool, string>;
