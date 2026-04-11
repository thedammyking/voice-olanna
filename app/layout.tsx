import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import { Providers } from './providers';
import { Header } from '@/components/shared/Header';
import { NavBar } from '@/components/shared/NavBar';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Olanna Agent Demo',
  description: 'Talk or type — intelligent order management demo',
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <Providers>
          <div className="min-h-screen flex flex-col items-center px-4 pt-8 pb-16">
            <Header />
            <NavBar />
            <main className="w-full max-w-[680px] flex flex-col gap-3">
              {children}
            </main>
          </div>
        </Providers>
      </body>
    </html>
  );
}
