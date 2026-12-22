import { useEffect, useRef } from 'react';
import { bodyFor, keyExamples } from './body.ts';
import { drawBody } from './draw.ts';
import { TRAIT_TEXT, type Trait } from './traits.ts';
import { useCanvasSize } from './use-canvas-size.ts';

/** Shows what the bodies mean, drawn by the same code as the island. */
export function TraitKeys({ shown }: { shown: readonly Trait[] }) {
  const [first] = shown;
  if (!first) return null;
  if (shown.length === 1) return <TraitKey trait={first} />;
  return (
    <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,22rem),1fr))] bg-field py-1">
      {shown.map((trait) => (
        <TraitKey key={trait} trait={trait} small />
      ))}
    </div>
  );
}

function TraitKey({ trait, small = false }: { trait: Trait; small?: boolean }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const { low, high } = TRAIT_TEXT[trait];

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !size) return;
    const { width, height, density } = size;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const examples = keyExamples(trait);
    const spacing = width / examples.length;
    const radius = Math.min(12, spacing / 5.6);
    examples.forEach((example, index) => {
      context.setTransform(density, 0, 0, density, (index + 0.6) * spacing * density, (height / 2) * density);
      drawBody(context, bodyFor(example, [trait]), radius);
    });
  }, [trait, size]);

  return (
    <div
      className={`flex items-center justify-center bg-field text-field-text max-sm:gap-1 max-sm:px-2 ${small ? 'gap-1 px-2 text-sm' : 'gap-3 px-4 py-1'}`}
    >
      <span className="shrink-0 text-right sm:w-20">{low}</span>
      <canvas ref={canvasRef} aria-hidden="true" className={`w-full max-w-sm min-w-0 ${small ? 'h-9' : 'h-14'}`} />
      <span className="shrink-0 sm:w-20">{high}</span>
    </div>
  );
}
