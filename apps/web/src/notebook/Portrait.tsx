import { useEffect, useRef } from 'react';
import { bodyFor, type Visible } from '../island/body.ts';
import { drawBody } from '../island/draw.ts';
import { TRAITS } from '../island/traits.ts';
import { useCanvasSize } from '../island/use-canvas-size.ts';

/** One creature with all of its traits at once. */
export function Portrait({ speed, size, sensing, warmth, stored }: Visible) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const area = useCanvasSize(canvasRef);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !area) return;
    const { width, height, density } = area;
    context.setTransform(density, 0, 0, density, 0, 0);
    context.clearRect(0, 0, width, height);
    context.lineCap = 'round';
    const body = bodyFor({ speed, size, sensing, warmth, stored }, TRAITS);
    const radius = 20;
    // Centers the body together with its tail.
    context.translate(width / 2 + (body.tail * radius) / 2, height / 2);
    drawBody(context, body, radius);
  }, [area, speed, size, sensing, warmth, stored]);

  return <canvas ref={canvasRef} aria-hidden="true" className="h-24 w-full bg-field" />;
}
