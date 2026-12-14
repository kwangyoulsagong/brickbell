import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { RelayProvider } from '@/shared/api/relay';
import { TrademarkNotice } from '@/shared/ui';
import './globals.css';

export const metadata: Metadata = {
  title: 'BrickBell',
  description: '브릭 팬을 위한 가격·단종 알림과 진열 도우미',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ko">
      <body className="bg-default text-16 text-primary flex min-h-dvh flex-col font-sans antialiased">
        <RelayProvider>
          <main className="mx-auto w-full max-w-[1080px] flex-1 px-4 py-6 md:px-6 md:py-9">{children}</main>
        </RelayProvider>
        <TrademarkNotice />
      </body>
    </html>
  );
}
