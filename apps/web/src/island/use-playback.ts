import { useEffect } from 'react';
import type { WorldPlayer } from './world-player.ts';

/** After a hidden tab or a hiccup, continue from where we were instead of jumping ahead. */
const LONGEST_STEP = 0.1;

/** Lets time pass in a world. It also runs while the island itself is not on screen. */
export function usePlayback(
  player: WorldPlayer,
  { playing, speed, onFrame }: { playing: boolean; speed: number; onFrame: (newSeason: boolean) => void },
): void {
  useEffect(() => {
    if (!playing) return;
    let previous: number | null = null;
    const frame = (now: number) => {
      const seconds = previous === null ? 0 : Math.min(LONGEST_STEP, (now - previous) / 1000);
      previous = now;
      onFrame(player.advance(seconds, speed));
      request = requestAnimationFrame(frame);
    };
    let request = requestAnimationFrame(frame);
    return () => cancelAnimationFrame(request);
  }, [player, playing, speed, onFrame]);
}
