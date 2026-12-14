import { cva } from 'class-variance-authority';

export const buttonVariants = cva(
  [
    'relative inline-flex cursor-pointer items-center justify-center rounded-md font-sans font-bold whitespace-nowrap',
    'transition-transform duration-100 active:scale-[.98] motion-reduce:transition-none motion-reduce:active:scale-100',
    'outline-focus focus-visible:outline-3 focus-visible:outline-offset-2',
    'disabled:cursor-not-allowed disabled:active:scale-100',
  ],
  {
    variants: {
      variant: {
        primary:
          'bg-action-primary text-inverse not-disabled:hover:bg-action-primary-hover not-disabled:active:bg-action-primary-pressed',
        secondary: 'bg-action-secondary text-primary',
        ghost: 'bg-transparent text-primary not-disabled:hover:bg-action-secondary',
      },
      size: {
        // 보이는 높이는 36px 이고, 누르는 영역은 위아래 4px 씩 넓혀 44px 로 맞춘다
        sm: 'h-9 gap-1.5 px-3 text-14 before:absolute before:-inset-y-1 before:inset-x-0',
        md: 'h-11 gap-1.5 px-4 text-16',
        lg: 'h-13 gap-2 px-5 text-16',
      },
    },
    defaultVariants: { variant: 'primary', size: 'md' },
  },
);
