import type { ScaleLinear } from 'd3-scale';
import { useEffect, useRef } from 'react';
import { bodyFor, keyExamples } from '../island/body.ts';
import { drawBody } from '../island/draw.ts';
import { TRAIT_SCALE, type Trait } from '../island/traits.ts';
import { useCanvasSize } from '../island/use-canvas-size.ts';

/** Shows what bodies look like at different places on the axis above. */
export function BodyScale({ trait, x }: { trait: Trait; x: ScaleLinear<number, number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !size) return;
    const { width, height, density } = size;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const { gene } = TRAIT_SCALE[trait];
    for (const example of keyExamples(trait)) {
      const value = gene ? example[gene] : example.stored;
      context.setTransform(density, 0, 0, density, x(value) * density, (height / 2) * density);
      drawBody(context, bodyFor(example, [trait]), width < 480 ? 7 : 10);
    }
  });

  return <canvas ref={canvasRef} aria-hidden="true" className="block h-12 w-full bg-field" />;
}
