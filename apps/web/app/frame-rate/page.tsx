import type { Metadata } from 'next';
import { FrameRate } from './FrameRate.tsx';

export const metadata: Metadata = { title: 'Frame rate, Digital Organism Lab', robots: { index: false } };

/** A tool for developers. Open it on a real device to see how fast it draws. */
export default function FrameRatePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-4">
      <h1 className="mb-3 font-notes text-xl">Frame rate</h1>
      <FrameRate />
    </main>
  );
}
