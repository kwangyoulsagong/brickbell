import type { ReactNode } from 'react';

export function SetGrid({ children }: { children: ReactNode }) {
  return <ul className="mt-2 grid grid-cols-2 gap-3 md:grid-cols-4 md:gap-4">{children}</ul>;
}
