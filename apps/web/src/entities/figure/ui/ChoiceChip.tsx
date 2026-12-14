import { chipVariants, cn } from 'design-system';
import type { ComponentProps } from 'react';

interface ChoiceChipProps extends Omit<ComponentProps<'button'>, 'type' | 'aria-pressed'> {
  isSelected: boolean;
}

/** 회색 칸 위에 놓이는 칩. 고르지 않은 칩은 흰 바탕이라야 칸과 구분된다 */
export function ChoiceChip({ isSelected, className, ...buttonProps }: ChoiceChipProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      aria-pressed={isSelected}
      className={cn(
        chipVariants({ isSelected }),
        'text-14 cursor-pointer whitespace-nowrap',
        isSelected ? '' : 'bg-default',
        className,
      )}
    />
  );
}
