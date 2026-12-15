import { cn } from 'design-system';

export interface SwatchColor {
  name: string;
  /** 고른 것을 구분하는 값. 보통은 색 그대로다 */
  value: string;
  /** 같은 색의 투명한 것처럼 value 만으로 그릴 수 없을 때 쓴다 */
  background?: string;
}

interface ColorSwatchesProps {
  label: string;
  value: string;
  onChange: (color: string) => void;
  colors: readonly SwatchColor[];
  /** 색 이름이 원본 영어일 때 */
  nameLanguage?: string;
  className?: string;
}

const SELECTED_RING = '0 0 0 3px var(--bb-surface-card), 0 0 0 6px var(--bb-border-focus)';

/** 좁으면 옆으로 밀어서 본다. 누르는 자리는 44px, 보이는 원은 32px 다 */
export function ColorSwatches({ label, value, onChange, colors, nameLanguage, className }: ColorSwatchesProps) {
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
            lang={nameLanguage}
            aria-pressed={isSelected}
            onClick={() => onChange(color.value)}
            className="outline-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-full -outline-offset-2 focus-visible:outline-3"
          >
            <span
              className="border-default size-8 rounded-full border"
              style={{ background: color.background ?? color.value, boxShadow: isSelected ? SELECTED_RING : undefined }}
            />
          </button>
        );
      })}
    </div>
  );
}
