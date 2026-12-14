import { cn } from 'design-system';
import type { ComponentProps } from 'react';
import { Icon, type IconName } from './Icon';

interface IconButtonProps extends Omit<ComponentProps<'button'>, 'disabled' | 'children' | 'aria-label'> {
  icon: IconName;
  label: string;
  isDisabled?: boolean;
}

export function IconButton({ icon, label, isDisabled = false, className, ...buttonProps }: IconButtonProps) {
  return (
    <button
      {...buttonProps}
      type="button"
      aria-label={label}
      title={label}
      disabled={isDisabled}
      className={cn(
        'bg-default text-primary outline-focus grid size-11 shrink-0 cursor-pointer place-items-center rounded-full focus-visible:outline-3 focus-visible:outline-offset-2',
        'transition-transform duration-100 active:scale-[.94] motion-reduce:transition-none motion-reduce:active:scale-100',
        'disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100',
        className,
      )}
    >
      <Icon name={icon} />
    </button>
  );
}
