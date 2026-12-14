import { cn } from 'design-system';
import { useRef, type KeyboardEvent } from 'react';
import { Icon } from '@/shared/ui';
import { STUDIO_TABS, type StudioTab } from '../model/studioTabs';

interface StudioTabsProps {
  selected: StudioTab;
  onSelect: (tab: StudioTab) => void;
}

export const PANEL_ID = 'figure-panel';

export function StudioTabs({ selected, onSelect }: StudioTabsProps) {
  const listRef = useRef<HTMLDivElement>(null);

  const handleKeyDown = (event: KeyboardEvent) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const current = STUDIO_TABS.findIndex(({ id }) => id === selected);
    const next = (current + step + STUDIO_TABS.length) % STUDIO_TABS.length;
    const tab = STUDIO_TABS[next];
    if (!tab) return;
    onSelect(tab.id);
    listRef.current?.querySelectorAll('button')[next]?.focus();
  };

  return (
    <div ref={listRef} role="tablist" aria-label="바꿀 곳" onKeyDown={handleKeyDown} className="flex gap-0.5 md:gap-1">
      {STUDIO_TABS.map(({ id, label, icon }) => {
        const isSelected = id === selected;
        return (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={isSelected}
            aria-controls={PANEL_ID}
            tabIndex={isSelected ? 0 : -1}
            onClick={() => onSelect(id)}
            className={cn(
              'text-13 outline-focus flex h-14 min-w-0 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-md font-bold whitespace-nowrap -outline-offset-3 focus-visible:outline-3',
              isSelected ? 'bg-surface-card md:bg-default text-primary' : 'text-secondary hover:text-primary',
            )}
          >
            <Icon name={icon} />
            {label}
          </button>
        );
      })}
    </div>
  );
}
