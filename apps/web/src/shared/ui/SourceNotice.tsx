import { cn } from 'design-system';

/** 출처 표시는 CSV 를 쓰는 조건이다 — legal.md §2 */
export function SourceNotice({ className = 'mt-8' }: { className?: string }) {
  return (
    <p className={cn('text-13 text-secondary leading-5', className)}>
      세트 데이터 출처:{' '}
      <a
        href="https://rebrickable.com"
        className="text-link outline-focus underline underline-offset-2 focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        Rebrickable
      </a>
    </p>
  );
}
