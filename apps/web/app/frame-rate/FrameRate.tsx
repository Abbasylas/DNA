'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Choice } from '../../src/island/Choice.tsx';
import { filmCrowd } from '../../src/island/crowd.ts';
import { drawIsland, wholeView } from '../../src/island/draw.ts';
import { TRAIT_TEXT, TRAITS, type Trait } from '../../src/island/traits.ts';
import { useCanvasSize } from '../../src/island/use-canvas-size.ts';
import { SECONDS_PER_SEASON } from '../../src/island/world-player.ts';

const CROWDS = [500, 2000] as const;
const MEASURED_FRAMES = 120;

export function FrameRate() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const size = useCanvasSize(canvasRef);
  const [crowd, setCrowd] = useState<(typeof CROWDS)[number]>(500);
  const [trait, setTrait] = useState<Trait>('hunger');
  const [result, setResult] = useState<{ framesPerSecond: number; drawing: number } | null>(null);
  const film = useMemo(() => filmCrowd(crowd), [crowd]);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !size) return;
    const view = wholeView(size.width, size.height);
    let request = 0;
    let frames = 0;
    let started = 0;
    let drawing = 0;
    const frame = (now: number) => {
      if (frames === MEASURED_FRAMES) {
        setResult({ framesPerSecond: (frames * 1000) / (now - started), drawing: drawing / frames });
        frames = 0;
      }
      if (frames === 0) {
        started = now;
        drawing = 0;
      }
      const before = performance.now();
      const progress = (now / 1000 / SECONDS_PER_SEASON) % 1;
      drawIsland(context, { film, progress, trait, view, density: size.density });
      drawing += performance.now() - before;
      frames++;
      request = requestAnimationFrame(frame);
    };
    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [film, trait, size]);

  return (
    <>
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={`${crowd} creatures`}
        className="block aspect-5/3 w-full bg-field"
      />
      <Choice
        legend="Creatures"
        name="crowd"
        options={CROWDS.map((value) => ({ value, label: String(value) }))}
        value={crowd}
        onChange={setCrowd}
      />
      <Choice
        legend="Look at"
        name="trait"
        options={TRAITS.map((value) => ({ value, label: TRAIT_TEXT[value].name }))}
        value={trait}
        onChange={setTrait}
      />
      <p>
        {result
          ? `${result.framesPerSecond.toFixed(0)} frames per second. Our code takes ${result.drawing.toFixed(1)} ms per frame.`
          : 'Measuring…'}
      </p>
    </>
  );
}
