import { cva } from 'class-variance-authority';

/** 칩은 주소가 바뀌는 링크에 입힌다. 링크 컴포넌트는 앱마다 달라서 모양만 내보낸다. */
export const chipVariants = cva(
  [
    'inline-flex h-11 max-w-full shrink-0 items-center rounded-full px-4 font-sans text-16 font-bold',
    'transition-transform duration-100 active:scale-[.98] motion-reduce:transition-none motion-reduce:active:scale-100',
    'outline-focus focus-visible:outline-3 focus-visible:outline-offset-2',
  ],
  {
    variants: {
      isSelected: {
        true: 'bg-action-primary text-inverse',
        false: 'bg-action-secondary text-secondary hover:text-primary',
      },
    },
    defaultVariants: { isSelected: false },
  },
);
