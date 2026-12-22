import type { GeneStats } from '@organism/engine';
import { TRAIT_SCALE, type Trait } from '../island/traits.ts';
import type { SeasonRecord } from '../island/world-player.ts';

export interface Bin {
  readonly from: number;
  readonly to: number;
  readonly creatures: number;
  /** Part of the whole population, from 0 to 1. Comparable between seasons of different size. */
  readonly share: number;
}

/** The bars of a chart, cut to the shown part of the scale. */
export function binsOf({ histogram }: GeneStats, trait: Trait, [low, high]: readonly [number, number]): Bin[] {
  const { min, max } = TRAIT_SCALE[trait];
  const width = (max - min) / histogram.length;
  const total = histogram.reduce((sum, creatures) => sum + creatures, 0);
  return histogram
    .map((creatures, index) => ({
      from: min + index * width,
      to: min + (index + 1) * width,
      creatures,
      share: creatures / Math.max(1, total),
    }))
    .filter(({ from, to }) => from >= low - width / 1000 && to <= high + width / 1000);
}

/** The part of the scale to show: the usual part, and more if any creature so far went beyond it. */
export function shownRange(history: readonly SeasonRecord[], trait: Trait): readonly [number, number] {
  const { min, max, usual } = TRAIT_SCALE[trait];
  const bins = history[0]?.traits?.[trait].histogram.length ?? 1;
  const width = (max - min) / bins;
  let first = Math.floor((usual[0] - min) / width + 0.001);
  let last = Math.ceil((usual[1] - min) / width - 0.001) - 1;
  for (const { traits } of history) {
    traits?.[trait].histogram.forEach((creatures, index) => {
      if (creatures === 0) return;
      first = Math.min(first, index);
      last = Math.max(last, index);
    });
  }
  return [min + first * width, min + (last + 1) * width];
}

const STEPS = [1, 2, 4, 6, 12, 24, 48, 96, 192];
const MOST_ROWS = 8;

/** Evenly spaced seasons for the archive. The first and the current one are always there. */
export function archiveSeasons(current: number): number[] {
  const step = STEPS.find((size) => current / size <= MOST_ROWS - 1) ?? Math.ceil(current / (MOST_ROWS - 1));
  const seasons = [1];
  for (let season = step; season < current; season += step) if (season > 1) seasons.push(season);
  if (current > 1) seasons.push(current);
  return seasons;
}
