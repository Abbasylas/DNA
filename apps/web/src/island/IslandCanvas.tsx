import { useEffect, useRef } from 'react';
import { blendViews, closeView, drawIsland, wholeView } from './draw.ts';
import type { Trait } from './traits.ts';
import { useCanvasSize } from './use-canvas-size.ts';
import type { WorldPlayer } from './world-player.ts';

const ZOOM_SECONDS = 0.25;
/** After a hidden tab or a hiccup, continue from where we were instead of jumping ahead. */
const LONGEST_STEP = 0.1;

interface Props {
  readonly player: WorldPlayer;
  readonly playing: boolean;
  readonly speed: number;
  readonly trait: Trait;
  readonly whole: boolean;
  /** Changes whenever the player has jumped to another season. */
  readonly season: number;
  readonly label: string;
  /** Shows one still picture per season. */
  readonly still: boolean;
  readonly onSeason: () => void;
}

export function IslandCanvas({ player, playing, speed, trait, whole, season, label, still, onSeason }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const zoomRef = useRef(whole ? 1 : 0);
  const size = useCanvasSize(canvasRef);

  useEffect(() => {
    const context = canvasRef.current?.getContext('2d');
    if (!context || !size) return;
    const close = closeView(size.width, size.height);
    const wide = wholeView(size.width, size.height);
    const zoomTarget = whole ? 1 : 0;
    let request = 0;
    let previous: number | null = null;

    const frame = (now: number) => {
      const seconds = previous === null ? 0 : Math.min(LONGEST_STEP, (now - previous) / 1000);
      previous = now;
      if (playing && player.advance(seconds, speed)) onSeason();

      const zoomStep = still ? 1 : seconds / ZOOM_SECONDS;
      const zoom = zoomRef.current;
      zoomRef.current = zoomTarget > zoom ? Math.min(zoomTarget, zoom + zoomStep) : Math.max(zoomTarget, zoom - zoomStep);

      drawIsland(context, {
        film: player.film,
        // Just after the start, when newborns and food have fully appeared.
        progress: still ? 0.05 : player.progress,
        trait,
        view: blendViews(close, wide, zoomRef.current),
        density: size.density,
      });
      if (playing || zoomRef.current !== zoomTarget) request = requestAnimationFrame(frame);
    };
    request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [player, playing, speed, trait, whole, season, still, size, onSeason]);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label={label}
      className="block h-[clamp(16rem,calc(100dvh-20rem),38rem)] max-sm:h-[clamp(14rem,calc(100dvh-27rem),24rem)] w-full bg-field"
    />
  );
}
