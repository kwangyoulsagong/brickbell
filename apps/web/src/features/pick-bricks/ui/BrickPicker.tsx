'use client';

import { useEffect, useState } from 'react';
import {
  BRICK_COLORS,
  BRICK_KINDS,
  BRICK_PARTS,
  BRICK_THEMES,
  findColor,
  loadThemeParts,
  type BrickPart,
} from '@/entities/brick';
import { ChoiceChip, ColorSwatches } from '@/shared/ui';
import { ALL, type BrickFilter, type KindFilter } from '../model/brickFilter';
import { BrickGrid } from './BrickGrid';
import { ThemeDialog } from './ThemeDialog';

interface BrickPickerProps {
  filter: BrickFilter;
  onFilterChange: (filter: BrickFilter) => void;
  picked: string | null;
  onPick: (id: string) => void;
  color: string;
  onColorChange: (color: string) => void;
  onMessage: (message: string) => void;
}

const THEME_FAILED = '테마를 불러오지 못했어요. 다시 골라 주세요';
const KIND_CHIPS: readonly { id: KindFilter; label: string }[] = [{ id: ALL, label: '모든 종류' }, ...BRICK_KINDS];
/** 투명한 색은 무늬로 구분한다. 같은 색의 불투명한 것과 헷갈리지 않는다 */
const CLEAR_PATTERN = 'repeating-linear-gradient(135deg, transparent 0 4px, rgb(255 255 255 / 55%) 4px 7px)';
const SWATCHES = BRICK_COLORS.map(({ id, name, hex, isClear }) => ({
  name,
  value: id,
  background: isClear ? `${CLEAR_PATTERN}, ${hex}` : hex,
}));

export function BrickPicker({
  filter,
  onFilterChange,
  picked,
  onPick,
  color,
  onColorChange,
  onMessage,
}: BrickPickerProps) {
  const [themeParts, setThemeParts] = useState<{ slug: string; parts: readonly BrickPart[] } | null>(null);
  const [isChoosingTheme, setIsChoosingTheme] = useState(false);
  const theme = BRICK_THEMES.find(({ slug }) => slug === filter.theme);

  useEffect(() => {
    if (filter.theme === ALL || themeParts?.slug === filter.theme) return;
    let isLatest = true;
    const previous = themeParts?.slug ?? ALL;
    loadThemeParts(filter.theme).then(
      (parts) => {
        if (isLatest) setThemeParts({ slug: filter.theme, parts });
      },
      () => {
        if (!isLatest) return;
        onFilterChange({ ...filter, theme: previous });
        onMessage(THEME_FAILED);
      },
    );
    return () => {
      isLatest = false;
    };
  }, [filter, themeParts, onFilterChange, onMessage]);

  const inTheme = filter.theme === ALL ? BRICK_PARTS : themeParts?.slug === filter.theme ? themeParts.parts : [];
  const parts = filter.kind === ALL ? inTheme : inTheme.filter(({ kind }) => kind === filter.kind);
  const isLoading = filter.theme !== ALL && themeParts?.slug !== filter.theme;

  return (
    <div className="flex flex-col gap-3 md:h-full md:min-h-0">
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setIsChoosingTheme(true)}
        className="bg-default text-16 outline-focus flex h-12 w-full shrink-0 cursor-pointer items-center justify-between rounded-md px-4 font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <span className="text-secondary text-14 font-medium">테마</span>
        <span lang={theme ? 'en' : undefined} className="truncate">
          {theme?.name ?? '모든 테마'}
        </span>
      </button>
      <div
        role="group"
        aria-label="종류"
        className="-mx-4 flex shrink-0 [scrollbar-width:none] gap-2 overflow-x-auto px-4 py-1"
      >
        {KIND_CHIPS.map(({ id, label }) => (
          <ChoiceChip key={id} isSelected={id === filter.kind} onClick={() => onFilterChange({ ...filter, kind: id })}>
            {label}
          </ChoiceChip>
        ))}
      </div>
      <ColorSwatches
        label="색"
        nameLanguage="en"
        colors={SWATCHES}
        value={color}
        onChange={onColorChange}
        className="-mx-1"
      />
      {parts.length === 0 && !isLoading ? (
        <div role="status" className="flex flex-col items-start gap-3 py-6">
          <p>여기에는 부품이 없어요</p>
          <button
            type="button"
            onClick={() => onFilterChange({ ...filter, kind: ALL })}
            className="text-link outline-focus h-11 cursor-pointer font-bold underline underline-offset-2 focus-visible:outline-3"
          >
            모든 종류 보기
          </button>
        </div>
      ) : (
        <BrickGrid parts={parts} picked={picked} hex={findColor(color)?.hex ?? '#ffffff'} onPick={onPick} />
      )}
      {isChoosingTheme ? (
        <ThemeDialog
          selected={filter.theme}
          onSelect={(slug) => onFilterChange({ ...filter, theme: slug })}
          onClose={() => setIsChoosingTheme(false)}
        />
      ) : null}
    </div>
  );
}
