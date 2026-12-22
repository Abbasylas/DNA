import { Notebook } from '../src/notebook/Notebook.tsx';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-7xl px-4 py-4 sm:px-6">
      <h1 className="mb-3 font-notes text-xl">Digital Organism Lab</h1>
      <Notebook />
    </main>
  );
}
