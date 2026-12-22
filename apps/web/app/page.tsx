import { Island } from '../src/island/Island.tsx';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-5xl px-4 py-4 sm:px-6">
      <h1 className="mb-3 font-notes text-xl">Digital Organism Lab</h1>
      <Island />
    </main>
  );
}
