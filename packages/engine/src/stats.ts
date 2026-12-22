import { GENES, geneValue, type GeneName } from './genes.ts';
import type { Creature } from './island.ts';

export const HISTOGRAM_BINS = 40;

export interface GeneStats {
  readonly average: number;
  /** Standard deviation: how different the creatures are from each other. */
  readonly spread: number;
  /** Creatures in each of 40 equal steps between the gene's lowest and highest value. */
  readonly histogram: readonly number[];
}

/** Describes one gene across a population, or returns null if nobody is left. */
export function geneStats(creatures: readonly Creature[], name: GeneName): GeneStats | null {
  if (creatures.length === 0) return null;
  const { min, max } = GENES[name];
  const values = creatures.map((creature) => geneValue(creature.genome, name));
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - average) * (value - average), 0) / values.length;
  const histogram = new Array<number>(HISTOGRAM_BINS).fill(0);
  for (const value of values) {
    const bin = Math.min(HISTOGRAM_BINS - 1, Math.floor(((value - min) / (max - min)) * HISTOGRAM_BINS));
    histogram[bin] = (histogram[bin] ?? 0) + 1;
  }
  return { average, spread: Math.sqrt(variance), histogram };
}
