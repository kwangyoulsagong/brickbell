'use client';

import {
  FIGURE_COLORS,
  FIGURE_PARTS,
  SLOT_OF_KIND,
  type DesignStore,
  type FigurePicks,
  type HandheldGroup,
  type PartKind,
} from '@/entities/figure';
import { ColorSwatches } from '@/shared/ui';
import { PartGrid } from './PartGrid';

interface PartPickerProps {
  store: DesignStore;
  picks: FigurePicks;
  kind: PartKind;
  group?: HandheldGroup;
  label: string;
}

export function PartPicker({ store, picks, kind, group, label }: PartPickerProps) {
  const slot = SLOT_OF_KIND[kind];

  return (
    <div className="flex flex-col gap-3 md:min-h-0 md:flex-1">
      {/* 목록이 길어서 색을 아래에 두면 닿지 않는다 */}
      <ColorSwatches
        colors={FIGURE_COLORS}
        label={`${label} 색`}
        value={picks.colors[kind]}
        onChange={(color) => store.paintKind(kind, color)}
      />
      <PartGrid
        label={label}
        parts={FIGURE_PARTS.filter((part) => part.kind === kind && (!group || part.group === group))}
        selectedId={picks.parts[slot]}
        color={picks.colors[kind]}
        onToggle={store.togglePart}
        onTakeOff={() => store.takeOff(slot)}
      />
    </div>
  );
}
