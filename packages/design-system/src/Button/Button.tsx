import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';
import { cn } from '../lib/cn';
import { buttonVariants } from './Button.variants';

export interface ButtonProps extends Omit<ComponentProps<'button'>, 'disabled'>, VariantProps<typeof buttonVariants> {
  isDisabled?: boolean;
  /** 글자 자리에 스피너를 보여 주고 다시 누르지 못하게 한다. 폭은 그대로다. */
  isLoading?: boolean;
}

export function Button({
  variant,
  size,
  isDisabled = false,
  isLoading = false,
  type = 'button',
  className,
  children,
  ...buttonProps
}: ButtonProps) {
  return (
    <button
      {...buttonProps}
      type={type}
      disabled={isDisabled || isLoading}
      aria-busy={isLoading}
      className={cn(buttonVariants({ variant, size }), isDisabled ? 'opacity-40' : '', className)}
    >
      <span className={cn('inline-flex items-center gap-[inherit]', isLoading ? 'opacity-0' : '')}>{children}</span>
      {isLoading ? (
        <span
          aria-hidden="true"
          className="absolute size-5 animate-spin rounded-full border-2 border-current border-t-transparent"
        />
      ) : null}
    </button>
  );
}
