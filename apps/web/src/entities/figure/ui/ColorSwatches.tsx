import { cn } from 'design-system';
import { FIGURE_COLORS, type PaletteColor } from '../model/palette';

interface ColorSwatchesProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  colors?: readonly PaletteColor[];
  className?: string;
}

const SELECTED_RING = '0 0 0 3px var(--bb-surface-card), 0 0 0 6px var(--bb-border-focus)';

/** 좁으면 옆으로 밀어서 본다. 누르는 자리는 44px, 보이는 원은 32px 다 */
export function ColorSwatches({ label, value, onChange, colors = FIGURE_COLORS, className }: ColorSwatchesProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className={cn('flex shrink-0 [scrollbar-width:none] overflow-x-auto overscroll-x-contain', className)}
    >
      {colors.map((color) => {
        const isSelected = color.value === value;
        return (
          <button
            key={color.value}
            type="button"
            aria-label={color.name}
            aria-pressed={isSelected}
            onClick={() => onChange(color.value)}
            className="outline-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-2 focus-visible:outline-3"
          >
            <span
              className="border-default size-8 rounded-full border"
              style={{ backgroundColor: color.value, boxShadow: isSelected ? SELECTED_RING : undefined }}
            />
          </button>
        );
      })}
    </div>
  );
}
