import type { ReactNode } from 'react';

export function SetGrid({ children }: { children: ReactNode }) {
  return <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-6 md:grid-cols-4 md:gap-x-4 md:gap-y-8">{children}</ul>;
}
