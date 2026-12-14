import type { ReactNode } from 'react';

export function PageTitle({ children }: { children: ReactNode }) {
  return (
    <h1 className="text-28 md:text-38 leading-[1.25] font-extrabold tracking-[-0.025em] text-balance">{children}</h1>
  );
}
