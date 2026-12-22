import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import type { ReactNode } from 'react';
import './globals.css';

// The fonts come from npm packages, so builds never fetch them from another site.
const literata = localFont({
  src: '../node_modules/@fontsource-variable/literata/files/literata-latin-wght-normal.woff2',
  variable: '--literata',
  weight: '200 900',
});
const atkinson = localFont({
  src: [
    {
      path: '../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-400-normal.woff2',
      weight: '400',
    },
    {
      path: '../node_modules/@fontsource/atkinson-hyperlegible/files/atkinson-hyperlegible-latin-700-normal.woff2',
      weight: '700',
    },
  ],
  variable: '--atkinson',
});

export const metadata: Metadata = {
  title: 'Digital Organism Lab',
  description: 'Watch a small population, change one thing and see what follows.',
};

export const viewport: Viewport = { themeColor: '#e9ede7' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${literata.variable} ${atkinson.variable}`}>
      <body>{children}</body>
    </html>
  );
}
