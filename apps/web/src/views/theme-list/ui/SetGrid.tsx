import { cn } from 'design-system';
import type { ComponentProps } from 'react';

export function SetGrid({ className, ...listProps }: ComponentProps<'ul'>) {
  return <ul {...listProps} className={cn('mt-2 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4', className)} />;
}
