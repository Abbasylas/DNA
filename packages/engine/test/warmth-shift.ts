import { createIsland, geneStats, runSeason, type Conditions } from '../src/index.ts';

/**
 * Lets 20 worlds settle for 24 seasons, applies the change, and returns how far the average
 * preferred temperature has moved in each after 24 more. An extinct world gives NaN.
 */
export function warmthShifts(change: Partial<Conditions>): number[] {
  return Array.from({ length: 20 }, (_, index) => {
    let state = createIsland({ seed: index + 1 });
    for (let i = 0; i < 24; i++) state = runSeason(state).state;
    const before = geneStats(state.creatures, 'warmth')?.average ?? Number.NaN;
    for (let i = 0; i < 24; i++) state = runSeason(state, change).state;
    return (geneStats(state.creatures, 'warmth')?.average ?? Number.NaN) - before;
  });
}
