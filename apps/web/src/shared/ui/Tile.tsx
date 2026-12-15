import { cn } from 'design-system';
import type { ComponentProps } from 'react';

interface TileProps extends Omit<ComponentProps<'button'>, 'type' | 'aria-pressed' | 'aria-label'> {
  label: string;
  isSelected: boolean;
}

export function Tile({ label, isSelected, className, ...buttonProps }: TileProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      aria-label={label}
      aria-pressed={isSelected}
      className={cn(
        'bg-default outline-focus grid aspect-square cursor-pointer place-items-center rounded-md p-1 focus-visible:outline-3',
        'transition-transform duration-100 active:scale-[.96] motion-reduce:transition-none motion-reduce:active:scale-100',
        isSelected ? 'shadow-[0_0_0_3px_var(--bb-border-focus)]' : '',
        className,
      )}
    />
  );
}
