import { GENES, geneStats, geneValue, RULES, type Creature, type GeneName, type GeneStats } from '@organism/engine';

export const TRAITS = ['warmth', 'speed', 'size', 'sight', 'hunger'] as const;
export type Trait = (typeof TRAITS)[number];

/** The traits that creatures are born with. */
export type GeneTrait = Exclude<Trait, 'hunger'>;

interface TraitText {
  readonly name: string;
  readonly explanation: string;
  /** What it changes on a body. */
  readonly sign: string;
  readonly low: string;
  readonly high: string;
}

export const TRAIT_TEXT: Readonly<Record<Trait, TraitText>> = {
  warmth: {
    name: 'Warmth',
    explanation: 'Body shape shows the temperature a creature likes. Living far from it costs energy.',
    sign: 'the body shape',
    low: 'Likes cold',
    high: 'Likes heat',
  },
  speed: {
    name: 'Speed',
    explanation: 'Color and tail length show speed. Fast creatures reach food first, but tire sooner.',
    sign: 'the color and tail',
    low: 'Slow',
    high: 'Fast',
  },
  size: {
    name: 'Size',
    explanation: 'Large creatures store more food, but need more to keep going.',
    sign: 'the whole body',
    low: 'Small',
    high: 'Large',
  },
  sight: {
    name: 'Sight',
    explanation: 'Eye size shows how far away a creature notices food.',
    sign: 'the eye',
    low: 'Sees near',
    high: 'Sees far',
  },
  hunger: {
    name: 'Hunger',
    explanation: 'The belly shows stored food. A creature that runs out dies.',
    sign: 'the belly',
    low: 'Starving',
    high: 'Full',
  },
};

/** Explains what the bodies mean for the traits that are shown. */
export function explainTraits(shown: readonly Trait[]): string {
  const [first] = shown;
  if (!first) return 'All creatures look the same now. Choose what you want to see.';
  if (shown.length === 1) return TRAIT_TEXT[first].explanation;
  const signs = shown.map((trait) => `${TRAIT_TEXT[trait].name.toLowerCase()} ${TRAIT_TEXT[trait].sign}`);
  const list = `${signs.slice(0, -1).join(', ')} and ${signs.at(-1)}`;
  return `${TRAIT_TEXT[first].name} changes ${list.slice(first.length + 1)}.`;
}

/** How a trait is measured. Every trait except hunger is a gene and stays the same for life. */
export const TRAIT_SCALE: Readonly<
  Record<
    Trait,
    {
      gene: GeneName | null;
      min: number;
      max: number;
      /** The part that charts always show. They show more if creatures go beyond it. */
      usual: readonly [number, number];
      format: (value: number) => string;
      /** For axes, where space is short. */
      short: (value: number) => string;
    }
  >
> = {
  warmth: {
    gene: 'warmth',
    min: GENES.warmth.min,
    max: GENES.warmth.max,
    usual: [7.5, 30],
    format: (value) => `${value.toFixed(1)} °C`,
    short: (value) => `${value}°`,
  },
  speed: {
    gene: 'speed',
    min: GENES.speed.min,
    max: GENES.speed.max,
    usual: [0.5, 2.5],
    format: (value) => value.toFixed(2),
    short: String,
  },
  size: {
    gene: 'size',
    min: GENES.size.min,
    max: GENES.size.max,
    usual: [0.6, 1.5],
    format: (value) => value.toFixed(2),
    short: String,
  },
  sight: {
    gene: 'sensing',
    min: GENES.sensing.min,
    max: GENES.sensing.max,
    usual: [20, 100],
    format: (value) => value.toFixed(0),
    short: String,
  },
  hunger: {
    gene: null,
    min: 0,
    max: 1,
    usual: [0, 1],
    format: (value) => `${(value * 100).toFixed(0)}% full`,
    short: (value) => `${(value * 100).toFixed(0)}%`,
  },
};

/** The value of a trait. For hunger, this is the share of its store that was full when the season began. */
export function traitValue(creature: Creature, trait: Trait): number {
  const { gene } = TRAIT_SCALE[trait];
  if (gene) return geneValue(creature.genome, gene);
  return Math.min(1, creature.energy / (RULES.storage * geneValue(creature.genome, 'size')));
}

const HUNGER_BINS = 20;

/** Describes a trait across a population, or returns null if nobody is left. */
export function traitStats(creatures: readonly Creature[], trait: Trait): GeneStats | null {
  const { gene } = TRAIT_SCALE[trait];
  if (gene) return geneStats(creatures, gene);
  if (creatures.length === 0) return null;
  const values = creatures.map((creature) => traitValue(creature, trait));
  const average = values.reduce((sum, value) => sum + value, 0) / values.length;
  const variance = values.reduce((sum, value) => sum + (value - average) ** 2, 0) / values.length;
  const histogram = new Array<number>(HUNGER_BINS).fill(0);
  for (const value of values) {
    const bin = Math.min(HUNGER_BINS - 1, Math.floor(value * HUNGER_BINS));
    histogram[bin] = (histogram[bin] ?? 0) + 1;
  }
  return { average, spread: Math.sqrt(variance), histogram };
}
