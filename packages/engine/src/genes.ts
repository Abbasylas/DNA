import { bellCurve, type Random } from './random.ts';

/** Genes as whole steps, exactly as they are stored. See `GENES` for the size of a step. */
export interface Genome {
  readonly speed: number;
  readonly size: number;
  readonly sensing: number;
  readonly warmth: number;
}

export type GeneName = keyof Genome;

interface GeneRule {
  /** Steps in one unit, such as 1000 steps for speed 1. */
  readonly stepsPerUnit: number;
  readonly min: number;
  readonly max: number;
  /** Usual size of a mutation at mutation rate 1, in units. */
  readonly mutation: number;
  readonly founderAverage: number;
  readonly founderSpread: number;
}

export const GENES: Readonly<Record<GeneName, GeneRule>> = {
  speed: { stepsPerUnit: 1000, min: 0.2, max: 4, mutation: 0.12, founderAverage: 1.4, founderSpread: 0.25 },
  size: { stepsPerUnit: 1000, min: 0.5, max: 2, mutation: 0.06, founderAverage: 1, founderSpread: 0.1 },
  sensing: { stepsPerUnit: 10, min: 10, max: 150, mutation: 4, founderAverage: 50, founderSpread: 8 },
  warmth: { stepsPerUnit: 100, min: -5, max: 45, mutation: 1.2, founderAverage: 20, founderSpread: 2 },
};

export const GENE_NAMES = ['speed', 'size', 'sensing', 'warmth'] as const satisfies readonly GeneName[];

/** The value of a gene in units, such as 1.4 for speed. */
export function geneValue(genome: Genome, name: GeneName): number {
  return genome[name] / GENES[name].stepsPerUnit;
}

function toSteps(name: GeneName, value: number): number {
  const { min, max, stepsPerUnit } = GENES[name];
  return Math.round(Math.min(max, Math.max(min, value)) * stepsPerUnit);
}

function buildGenome(valueOf: (name: GeneName) => number): Genome {
  // Written out in a fixed order, because each value uses up random numbers.
  const speed = toSteps('speed', valueOf('speed'));
  const size = toSteps('size', valueOf('size'));
  const sensing = toSteps('sensing', valueOf('sensing'));
  const warmth = toSteps('warmth', valueOf('warmth'));
  return { speed, size, sensing, warmth };
}

export function founderGenome(random: Random): Genome {
  return buildGenome((name) => GENES[name].founderAverage + GENES[name].founderSpread * bellCurve(random));
}

export function mutate(parent: Genome, mutationRate: number, random: Random): Genome {
  return buildGenome((name) => geneValue(parent, name) + GENES[name].mutation * mutationRate * bellCurve(random));
}
