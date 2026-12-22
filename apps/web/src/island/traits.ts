export const TRAITS = ['warmth', 'speed', 'size', 'sight', 'hunger'] as const;
export type Trait = (typeof TRAITS)[number];

export const TRAIT_TEXT: Readonly<
  Record<Trait, { name: string; explanation: string; low: string; high: string }>
> = {
  warmth: {
    name: 'Warmth',
    explanation: 'Body shape shows the temperature a creature likes. Living far from it costs energy.',
    low: 'Likes cold',
    high: 'Likes heat',
  },
  speed: {
    name: 'Speed',
    explanation: 'Color and tail length show speed. Fast creatures reach food first, but tire sooner.',
    low: 'Slow',
    high: 'Fast',
  },
  size: {
    name: 'Size',
    explanation: 'Large creatures store more food, but need more to keep going.',
    low: 'Small',
    high: 'Large',
  },
  sight: {
    name: 'Sight',
    explanation: 'Eye size shows how far away a creature notices food.',
    low: 'Sees near',
    high: 'Sees far',
  },
  hunger: {
    name: 'Hunger',
    explanation: 'The belly shows stored food. A creature that runs out dies.',
    low: 'Starving',
    high: 'Full',
  },
};
