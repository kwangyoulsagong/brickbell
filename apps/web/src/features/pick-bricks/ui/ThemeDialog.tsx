'use client';

import { useEffect, useRef, useState } from 'react';
import { BRICK_PARTS, BRICK_THEMES } from '@/entities/brick';
import { findThemes, THEME_GROUPS } from '@/entities/theme';
import { ALL } from '../model/brickFilter';

interface ThemeDialogProps {
  selected: string;
  onSelect: (slug: string) => void;
  onClose: () => void;
}

const ROW =
  'outline-focus flex h-12 w-full cursor-pointer items-center justify-between gap-3 rounded-md px-3 text-left -outline-offset-3 hover:bg-subtle focus-visible:outline-3';

function ThemeRow({
  label,
  count,
  isSelected,
  onClick,
}: {
  label: string;
  count: number;
  isSelected: boolean;
  onClick: () => void;
}) {
  return (
    <button type="button" aria-pressed={isSelected} onClick={onClick} className={ROW}>
      <span
        lang={label === '모든 테마' ? undefined : 'en'}
        className={isSelected ? 'text-16 truncate font-extrabold' : 'text-16 truncate'}
      >
        {label}
      </span>
      <span className="font-number text-14 text-secondary shrink-0">{count.toLocaleString('ko-KR')}</span>
    </button>
  );
}

/** 테마가 142개라 칩으로 늘어놓지 않고 창에서 고른다. PC 는 가운데에, 휴대폰은 아래에서 올라온다 */
export function ThemeDialog({ selected, onSelect, onClose }: ThemeDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [keyword, setKeyword] = useState('');
  const found = findThemes(BRICK_THEMES, keyword.trim());
  const groups = THEME_GROUPS.map((group) => ({
    ...group,
    themes: found.filter((theme) => theme.group === group.value),
  })).filter(({ themes }) => themes.length > 0);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  const choose = (slug: string) => {
    onSelect(slug);
    dialogRef.current?.close();
  };

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === dialogRef.current) dialogRef.current?.close();
      }}
      aria-label="테마 고르기"
      className="bg-default text-primary backdrop:bg-surface-overlay fixed inset-x-0 bottom-0 mx-auto mt-auto mb-0 flex h-[85dvh] w-full max-w-[390px] flex-col rounded-t-xl p-4 md:m-auto md:h-auto md:max-h-[640px] md:w-[480px] md:max-w-none md:rounded-xl"
    >
      <input
        type="search"
        aria-label="테마 이름으로 찾기"
        placeholder="테마 이름을 영어로 적어 보세요"
        autoComplete="off"
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
        className="bg-surface-card placeholder:text-tertiary outline-focus block h-12 w-full shrink-0 rounded-md px-4 focus-visible:outline-3 focus-visible:outline-offset-2"
      />
      <div className="-mx-1 mt-3 min-h-0 flex-1 overflow-y-auto overscroll-contain px-1">
        {keyword.trim() ? null : (
          <ThemeRow
            label="모든 테마"
            count={BRICK_PARTS.length}
            isSelected={selected === ALL}
            onClick={() => choose(ALL)}
          />
        )}
        {groups.length === 0 ? (
          <p role="status" className="text-secondary mt-4 px-3">
            그런 테마가 없어요. 영어로 적어 보세요
          </p>
        ) : null}
        {groups.map((group) => (
          <section key={group.value} aria-label={group.label} className="mt-4">
            <h3 className="text-14 text-secondary px-3 font-bold">{group.label}</h3>
            {group.themes.map((theme) => (
              <ThemeRow
                key={theme.slug}
                label={theme.name}
                count={theme.count}
                isSelected={theme.slug === selected}
                onClick={() => choose(theme.slug)}
              />
            ))}
          </section>
        ))}
      </div>
    </dialog>
  );
}
